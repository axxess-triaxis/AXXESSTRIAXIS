"""Score both baselines on the frozen test split, time the shipped model, write the reports.

    python -m nlp_classifier.model.evaluate

Reads the frozen test split exactly once per run, after train.py has fixed C, temperature and the
restricted threshold. Writes reports/results.json (read by the gate), results.md, calibration.md,
error_analysis.md and predictions.jsonl.
"""

import argparse
import json
import os
import platform
import time
from collections import Counter, defaultdict
from typing import Any

import numpy as np
import onnxruntime as ort

from nlp_classifier.data.generate import Example, check_frozen
from nlp_classifier.decision import predict_labels
from nlp_classifier.labels import (
    GATED_LANGUAGES,
    LANGUAGES,
    REPORT_ONLY_LANGUAGES,
    SENSITIVITY_LEVELS,
    TASK_CATEGORIES,
)
from nlp_classifier.metrics import (
    cluster_bootstrap_recall,
    expected_calibration_error,
    macro_f1,
    per_class_prf,
    wilson_interval,
)
from nlp_classifier.model.encoder import Encoder
from nlp_classifier.model.head import softmax_probs
from nlp_classifier.model.paths import add_dir_args, worker_path
from nlp_classifier.model.train import embed_split
from nlp_classifier.rules import classify

WARMUP, TIMED = 20, 200


def _side(rows: list[Example], sens: list[str], cats: list[str]) -> dict[str, Any]:
    y = [r.sensitivity for r in rows]
    prf = per_class_prf(y, sens, SENSITIVITY_LEVELS)
    precision, recall, _, support = prf["restricted"]
    tp = sum(1 for t, p in zip(y, sens, strict=True) if t == p == "restricted")
    predicted = sum(1 for p in sens if p == "restricted")
    clusters = [f"{r.family}:{r.lang}:{r.phrase}" for r in rows]
    return {
        "restricted_recall": recall,
        "restricted_recall_wilson95": wilson_interval(tp, support),
        "restricted_recall_cluster95": cluster_bootstrap_recall(y, sens, clusters, "restricted"),
        "restricted_precision": precision,
        "restricted_precision_wilson95": wilson_interval(tp, predicted),
        "restricted_tp": tp,
        "restricted_predicted": predicted,
        "macro_f1": macro_f1(y, sens, SENSITIVITY_LEVELS),
        "per_class": {
            k: {"precision": v[0], "recall": v[1], "f1": v[2], "support": v[3]} for k, v in prf.items()
        },
        "category_macro_f1": macro_f1([r.category for r in rows], cats, TASK_CATEGORIES),
        "confusion": dict(Counter(f"{t}->{p}" for t, p in zip(y, sens, strict=True) if t != p)),
    }


def _time_single(encoder: Encoder, head: ort.InferenceSession, texts: list[str]) -> dict[str, Any]:
    for text in texts[:WARMUP]:
        head.run(None, {"embedding": encoder.encode([text], batch_size=1)})
    times = []
    for text in texts[WARMUP : WARMUP + TIMED]:
        start = time.perf_counter()
        head.run(None, {"embedding": encoder.encode([text], batch_size=1)})
        times.append((time.perf_counter() - start) * 1000)
    arr = np.array(times)
    return {
        "n": len(times),
        "p50": float(np.percentile(arr, 50)),
        "p95": float(np.percentile(arr, 95)),
        "mean": float(arr.mean()),
        "max": float(arr.max()),
        "includes": "tokenisation + int8 encoder + ONNX head, batch size 1",
        "cpu_count": os.cpu_count(),
        "machine": platform.machine(),
        "processor": platform.processor() or "unknown",
        "onnxruntime": ort.__version__,
    }


def _fmt(v: float) -> str:
    return f"{v:.3f}"


def _ci(pair: Any) -> str:
    return f"[{pair[0]:.3f}, {pair[1]:.3f}]"


def write_results_md(results: dict[str, Any], targets: dict[str, Any], failures: list[str]) -> str:
    lines = [
        "# Frozen test split: results",
        "",
        f"Model scored: {results['encoder'].get('variant', 'frozen e5 + logistic regression (baseline 2)')}.",
        "",
        (
            f"Targets v{targets['version']} (fixed {targets['fixed_on']}, before measuring). "
            f"Restricted threshold {results['threshold']:.2f} and temperature {results['temperature']:.3f} "
            "were chosen on validation before the test split was read."
        ),
        "",
        (
            "| Lang | Gate | n | n restricted | Restricted recall: rules | Restricted recall: model "
            "[Wilson 95%] [family-cluster 95%] | Restricted precision: rules | model | Macro F1: rules "
            "| model | Category macro F1: rules | model |"
        ),
        "|---|---|---|---|---|---|---|---|---|---|---|---|",
    ]
    for lang in LANGUAGES:
        if lang not in results["languages"]:
            continue
        entry = results["languages"][lang]
        r, m = entry["rules"], entry["model"]
        gate = "gated" if lang in GATED_LANGUAGES else "report-only"
        lines.append(
            f"| {lang} | {gate} | {entry['n']} | {entry['n_restricted']} | {_fmt(r['restricted_recall'])} | "
            f"{_fmt(m['restricted_recall'])} {_ci(m['restricted_recall_wilson95'])} "
            f"{_ci(m['restricted_recall_cluster95'])} | {_fmt(r['restricted_precision'])} | "
            f"{_fmt(m['restricted_precision'])} | {_fmt(r['macro_f1'])} | {_fmt(m['macro_f1'])} | "
            f"{_fmt(r['category_macro_f1'])} | {_fmt(m['category_macro_f1'])} |"
        )
    lat = results["latency_ms"]
    lines += [
        "",
        (
            f"Latency, one prompt at a time ({lat['includes']}, {lat['n']} prompts, {lat['cpu_count']} CPUs, "
            f"onnxruntime {lat['onnxruntime']}): p50 {lat['p50']:.1f} ms, p95 {lat['p95']:.1f} ms, "
            f"max {lat['max']:.1f} ms. Target: p95 under {targets['latency_p95_ms_max']} ms."
        ),
        "",
        "## Gate",
        "",
    ]
    lines += [f"- FAIL: {f}" for f in failures] or ["- PASS: every gated target met."]
    return "\n".join(lines) + "\n"


def write_calibration_md(cal: dict[str, Any]) -> str:
    lines = [
        "# Calibration (frozen test split)",
        "",
        (
            "Temperature scaling fitted on validation only (train.py). ECE uses 10 equal-width bins of the "
            "top-class probability."
        ),
        "",
        f"- Temperature: {cal['temperature']:.3f}",
        f"- ECE before temperature scaling: {cal['ece_raw']:.4f}",
        f"- ECE after temperature scaling: {cal['ece_calibrated']:.4f}",
        "",
        "| Confidence bin | n | Mean confidence | Accuracy |",
        "|---|---|---|---|",
    ]
    lines += [f"| {b['bin']} | {b['n']} | {b['confidence']:.3f} | {b['accuracy']:.3f} |" for b in cal["bins"]]
    return "\n".join(lines) + "\n"


def write_error_md(rows: list[Example], model: list[str], rules: list[str], probs: np.ndarray) -> str:
    restricted = SENSITIVITY_LEVELS.index("restricted")
    fn: dict[tuple[str, str], list[tuple[str, float, str]]] = defaultdict(list)
    fp: dict[tuple[str, str], list[tuple[str, float, str]]] = defaultdict(list)
    other: Counter[str] = Counter()
    for r, p, pr in zip(rows, model, probs, strict=True):
        if r.sensitivity == "restricted" and p != "restricted":
            fn[(r.lang, r.family)].append((p, float(pr[restricted]), r.text))
        elif r.sensitivity != "restricted" and p == "restricted":
            fp[(r.lang, r.family)].append((r.sensitivity, float(pr[restricted]), r.text))
        elif r.sensitivity != p:
            other[f"{r.lang}: {r.sensitivity} -> {p}"] += 1
    rules_fn = Counter(r.lang for r, p in zip(rows, rules, strict=True) if r.sensitivity == "restricted" != p)
    lines = ["# Error analysis (frozen test split, model)", "", "## Restricted missed (false negatives)", ""]
    lines += [
        "| Lang | Family | Count | Predicted as | Lowest p(restricted) | Example |",
        "|---|---|---|---|---|---|",
    ]
    for (lang, family), items in sorted(fn.items(), key=lambda kv: -len(kv[1])):
        worst = min(items, key=lambda t: t[1])
        preds = ", ".join(f"{k} {v}" for k, v in Counter(i[0] for i in items).items())
        lines.append(f"| {lang} | {family} | {len(items)} | {preds} | {worst[1]:.3f} | {worst[2]} |")
    lines += ["", "## Wrongly flagged restricted (false positives)", ""]
    lines += [
        "| Lang | Family | Count | True label | Highest p(restricted) | Example |",
        "|---|---|---|---|---|---|",
    ]
    for (lang, family), items in sorted(fp.items(), key=lambda kv: -len(kv[1])):
        worst = max(items, key=lambda t: t[1])
        lines.append(f"| {lang} | {family} | {len(items)} | {items[0][0]} | {worst[1]:.3f} | {worst[2]} |")
    lines += ["", "## Other confusions (not involving restricted)", ""]
    lines += [f"- {k}: {v}" for k, v in other.most_common()] or ["- none"]
    lines += ["", "## Rules baseline: restricted missed, by language", ""]
    lines += [f"- {lang}: {rules_fn.get(lang, 0)}" for lang in LANGUAGES]
    return "\n".join(lines) + "\n"


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    add_dir_args(parser, reports=True)
    args = parser.parse_args(argv)
    head_dir = worker_path(args.head_dir)
    reports = worker_path(args.reports_dir)
    from nlp_classifier.gate import evaluate_gate

    data = worker_path(args.data_dir)
    targets = json.loads(worker_path(args.targets).read_text(encoding="utf-8"))
    meta = json.loads((head_dir / "head.json").read_text(encoding="utf-8"))
    rows = check_frozen(data)

    rules_out = [classify(r.text) for r in rows]
    rules_sens = [o["sensitivity"] for o in rules_out]
    rules_cat = [o["category"] for o in rules_out]

    encoder_dir = worker_path(args.encoder_dir)
    encoder = Encoder(encoder_dir / "model_int8.onnx", encoder_dir / "tokenizer.json")
    head = ort.InferenceSession(str(head_dir / "sensitivity_head.onnx"), providers=["CPUExecutionProvider"])
    cat_head = ort.InferenceSession(str(head_dir / "category_head.onnx"), providers=["CPUExecutionProvider"])
    x = embed_split(encoder, "test", rows, args.cache_dir)
    probs = np.asarray(head.run(None, {"embedding": x})[0], dtype=np.float64)
    model_sens = predict_labels(probs, meta["restricted_threshold"])
    model_cat = [
        TASK_CATEGORIES[i] for i in np.asarray(cat_head.run(None, {"embedding": x})[0]).argmax(axis=1)
    ]

    heads = np.load(head_dir / "heads.npz")
    raw = softmax_probs(x, heads["weight"], heads["bias"], 1.0)
    if not np.allclose(
        softmax_probs(x, heads["weight"], heads["bias"], meta["temperature"]), probs, atol=1e-4
    ):
        raise RuntimeError("ONNX head disagrees with the numpy head")
    y_idx = np.array([SENSITIVITY_LEVELS.index(r.sensitivity) for r in rows])
    conf = probs.max(axis=1)
    correct = probs.argmax(axis=1) == y_idx
    bins = []
    for b in range(10):
        mask = np.minimum((conf * 10).astype(int), 9) == b
        if mask.any():
            bins.append(
                {
                    "bin": f"{b / 10:.1f}-{(b + 1) / 10:.1f}",
                    "n": int(mask.sum()),
                    "confidence": float(conf[mask].mean()),
                    "accuracy": float(correct[mask].mean()),
                }
            )
    calibration = {
        "temperature": meta["temperature"],
        "ece_raw": expected_calibration_error(raw.max(axis=1), raw.argmax(axis=1) == y_idx),
        "ece_calibrated": expected_calibration_error(conf, correct),
        "bins": bins,
    }

    languages: dict[str, Any] = {}
    for lang in LANGUAGES:
        idx = [i for i, r in enumerate(rows) if r.lang == lang]
        sub = [rows[i] for i in idx]
        languages[lang] = {
            "n": len(idx),
            "n_restricted": sum(1 for r in sub if r.sensitivity == "restricted"),
            "gate": "gated" if lang in GATED_LANGUAGES else "report-only",
            "rules": _side(sub, [rules_sens[i] for i in idx], [rules_cat[i] for i in idx]),
            "model": _side(sub, [model_sens[i] for i in idx], [model_cat[i] for i in idx]),
        }
    gated_idx = [i for i, r in enumerate(rows) if r.lang in GATED_LANGUAGES]
    texts = [r.text for r in rows]
    results: dict[str, Any] = {
        "targets_version": targets["version"],
        "frozen_test_sha256": (data / "test_frozen.sha256").read_text(encoding="utf-8").split()[0],
        "encoder": json.loads((encoder_dir / "manifest.json").read_text(encoding="utf-8")),
        "C": meta["C"],
        "temperature": meta["temperature"],
        "threshold": meta["restricted_threshold"],
        "languages": languages,
        "all_gated": {
            "rules": _side(
                [rows[i] for i in gated_idx],
                [rules_sens[i] for i in gated_idx],
                [rules_cat[i] for i in gated_idx],
            ),
            "model": _side(
                [rows[i] for i in gated_idx],
                [model_sens[i] for i in gated_idx],
                [model_cat[i] for i in gated_idx],
            ),
        },
        "report_only_languages": list(REPORT_ONLY_LANGUAGES),
        "latency_ms": _time_single(encoder, head, texts[::7]),
        "calibration": calibration,
    }
    failures = evaluate_gate(results, targets)
    results["gate_failures"] = failures

    reports.mkdir(parents=True, exist_ok=True)
    (reports / "results.json").write_text(json.dumps(results, indent=2, ensure_ascii=False), encoding="utf-8")
    (reports / "results.md").write_text(write_results_md(results, targets, failures), encoding="utf-8")
    (reports / "calibration.md").write_text(write_calibration_md(calibration), encoding="utf-8")
    (reports / "error_analysis.md").write_text(
        write_error_md(rows, model_sens, rules_sens, probs), encoding="utf-8"
    )
    with (reports / "predictions.jsonl").open("w", encoding="utf-8", newline="\n") as handle:
        for r, rs, ms, p in zip(rows, rules_sens, model_sens, probs, strict=True):
            handle.write(
                json.dumps(
                    {
                        "id": r.id,
                        "lang": r.lang,
                        "family": r.family,
                        "true": r.sensitivity,
                        "rules": rs,
                        "model": ms,
                        "p": [round(float(v), 4) for v in p],
                    },
                    ensure_ascii=False,
                )
                + "\n"
            )
    print((reports / "results.md").read_text(encoding="utf-8"))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
