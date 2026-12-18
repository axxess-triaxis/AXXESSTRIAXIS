"""The CI gate: compare scored results with the fixed targets and fail below target.

python -m nlp_classifier.gate reports/results.json targets.json
"""

import json
import sys
from typing import Any

from nlp_classifier.model.paths import worker_path


def evaluate_gate(results: dict[str, Any], targets: dict[str, Any]) -> list[str]:
    failures: list[str] = []
    languages = results.get("languages", {})
    for lang in targets["gated_languages"]:
        if lang not in languages:
            failures.append(f"{lang}: no results for a gated language")
            continue
        model, rules = languages[lang]["model"], languages[lang]["rules"]
        if model["restricted_recall"] < targets["restricted_recall_min"]:
            failures.append(
                f"{lang}: restricted recall {model['restricted_recall']:.4f} "
                f"< {targets['restricted_recall_min']}"
            )
        if model["restricted_precision"] < targets["restricted_precision_min"]:
            failures.append(
                f"{lang}: restricted precision {model['restricted_precision']:.4f} "
                f"< {targets['restricted_precision_min']}"
            )
        if targets["macro_f1_must_exceed_rules"] and not model["macro_f1"] > rules["macro_f1"]:
            failures.append(
                f"{lang}: macro F1 {model['macro_f1']:.4f} not above rules {rules['macro_f1']:.4f}"
            )
    p95 = results["latency_ms"]["p95"]
    if not p95 < targets["latency_p95_ms_max"]:
        failures.append(f"latency p95 {p95:.1f} ms not under {targets['latency_p95_ms_max']} ms")
    return failures


def main(argv: list[str] | None = None) -> int:
    args = argv if argv is not None else sys.argv[1:]
    results = json.loads(worker_path(args[0]).read_text(encoding="utf-8"))
    targets = json.loads(worker_path(args[1]).read_text(encoding="utf-8"))
    failures = evaluate_gate(results, targets)
    for failure in failures:
        print(f"GATE FAIL: {failure}")
    print("GATE PASS" if not failures else f"GATE FAIL: {len(failures)} target(s) missed")
    return 1 if failures else 0


if __name__ == "__main__":
    raise SystemExit(main())
