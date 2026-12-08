"""Turning class probabilities into a label, and choosing the restricted threshold on validation."""

from collections.abc import Sequence

import numpy as np

from nlp_classifier.labels import SENSITIVITY_LEVELS

RESTRICTED = SENSITIVITY_LEVELS.index("restricted")
THRESHOLD_GRID = tuple(round(0.05 + 0.01 * i, 2) for i in range(91))  # 0.05 .. 0.95


def predict_labels(probs: np.ndarray, threshold: float) -> list[str]:
    """Restricted if p(restricted) >= threshold, else the most likely of the other three levels."""
    others = probs.copy()
    others[:, RESTRICTED] = -np.inf
    fallback = others.argmax(axis=1)
    return [
        "restricted" if row[RESTRICTED] >= threshold else SENSITIVITY_LEVELS[int(alt)]
        for row, alt in zip(probs, fallback, strict=True)
    ]


def choose_threshold(
    probs: np.ndarray,
    y_true: Sequence[str],
    langs: Sequence[str],
    gated: Sequence[str],
    min_recall: float = 0.97,
) -> float:
    """Largest grid value keeping restricted recall >= min_recall in every gated language.

    Validation split only; never called on the test split.
    """
    y = np.asarray(y_true)
    lang = np.asarray(langs)
    p_restricted = probs[:, RESTRICTED]
    for t in sorted(THRESHOLD_GRID, reverse=True):
        ok = True
        for g in gated:
            mask = (lang == g) & (y == "restricted")
            if mask.any() and (p_restricted[mask] >= t).mean() < min_recall:
                ok = False
                break
        if ok:
            return t
    return THRESHOLD_GRID[0]
