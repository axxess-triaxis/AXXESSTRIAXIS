import json
from pathlib import Path

from nlp_classifier.model.select import select


def _head(tmp_path: Path, name: str, score: float) -> Path:
    head = tmp_path / name
    head.mkdir()
    (head / "head.json").write_text(json.dumps({"val_gated_macro_f1": score}), encoding="utf-8")
    return head


def test_higher_validation_score_wins(tmp_path: Path) -> None:
    assert select([("A", _head(tmp_path, "a", 0.80)), ("B", _head(tmp_path, "b", 0.85))]) == "B"


def test_tie_goes_to_the_simpler_first_candidate(tmp_path: Path) -> None:
    assert select([("A", _head(tmp_path, "a", 0.85)), ("B", _head(tmp_path, "b", 0.85))]) == "A"
