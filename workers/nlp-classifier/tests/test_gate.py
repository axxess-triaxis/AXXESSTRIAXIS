import copy
import json
from pathlib import Path
from typing import Any

from nlp_classifier.gate import evaluate_gate


def _targets(worker_dir: Path) -> dict[str, Any]:
    targets: dict[str, Any] = json.loads((worker_dir / "targets.json").read_text(encoding="utf-8"))
    return targets


def _passing() -> dict[str, Any]:
    side_model = {"restricted_recall": 0.97, "restricted_precision": 0.9, "macro_f1": 0.8}
    side_rules = {"restricted_recall": 0.2, "restricted_precision": 0.9, "macro_f1": 0.3}
    langs = {
        lang: {"model": dict(side_model), "rules": dict(side_rules)} for lang in ("en", "hi", "hi_latn", "ar")
    }
    langs["as"] = {
        "model": {"restricted_recall": 0.1, "restricted_precision": 0.1, "macro_f1": 0.1},
        "rules": dict(side_rules),
    }
    return {"languages": langs, "latency_ms": {"p95": 40.0}}


def test_passes_when_every_gated_target_is_met(worker_dir: Path) -> None:
    assert evaluate_gate(_passing(), _targets(worker_dir)) == []


def test_report_only_languages_do_not_gate(worker_dir: Path) -> None:
    assert evaluate_gate(_passing(), _targets(worker_dir)) == []


def test_fails_below_restricted_recall(worker_dir: Path) -> None:
    results = _passing()
    results["languages"]["ar"]["model"]["restricted_recall"] = 0.949
    failures = evaluate_gate(results, _targets(worker_dir))
    assert len(failures) == 1 and "ar" in failures[0] and "recall" in failures[0]


def test_fails_below_restricted_precision(worker_dir: Path) -> None:
    results = _passing()
    results["languages"]["hi"]["model"]["restricted_precision"] = 0.79
    assert any("precision" in f for f in evaluate_gate(results, _targets(worker_dir)))


def test_macro_f1_must_be_strictly_above_rules(worker_dir: Path) -> None:
    results = _passing()
    results["languages"]["en"]["model"]["macro_f1"] = results["languages"]["en"]["rules"]["macro_f1"]
    assert any("macro F1" in f for f in evaluate_gate(results, _targets(worker_dir)))


def test_fails_on_latency(worker_dir: Path) -> None:
    results = _passing()
    results["latency_ms"]["p95"] = 150.0
    assert any("p95" in f for f in evaluate_gate(results, _targets(worker_dir)))


def test_missing_gated_language_fails(worker_dir: Path) -> None:
    results = copy.deepcopy(_passing())
    del results["languages"]["hi_latn"]
    assert any("hi_latn" in f for f in evaluate_gate(results, _targets(worker_dir)))
