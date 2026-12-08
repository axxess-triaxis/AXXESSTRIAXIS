import numpy as np

from nlp_classifier.decision import choose_threshold, predict_labels

LEVELS = ("public", "internal", "confidential", "restricted")


def _probs(rows: list[tuple[float, float, float, float]]) -> np.ndarray:
    return np.array(rows, dtype=np.float64)


def test_restricted_when_probability_reaches_threshold() -> None:
    probs = _probs([(0.5, 0.1, 0.1, 0.3), (0.1, 0.6, 0.1, 0.2)])
    assert predict_labels(probs, 0.3) == ["restricted", "internal"]
    assert predict_labels(probs, 0.31) == ["public", "internal"]


def test_threshold_is_the_largest_that_keeps_recall_in_every_gated_language() -> None:
    # Restricted rows have p(restricted) 0.9, 0.6 (en) and 0.8, 0.4 (hi). Recall 1.0 in both needs t <= 0.4.
    probs = _probs([(0.1, 0, 0, 0.9), (0.4, 0, 0, 0.6), (0.2, 0, 0, 0.8), (0.6, 0, 0, 0.4), (0.9, 0, 0, 0.1)])
    y = ["restricted", "restricted", "restricted", "restricted", "public"]
    langs = ["en", "en", "hi", "hi", "en"]
    assert choose_threshold(probs, y, langs, gated=("en", "hi"), min_recall=0.97) == 0.4


def test_threshold_falls_back_to_the_floor() -> None:
    probs = _probs([(0.99, 0, 0, 0.01)])
    assert choose_threshold(probs, ["restricted"], ["en"], gated=("en",), min_recall=0.97) == 0.05
