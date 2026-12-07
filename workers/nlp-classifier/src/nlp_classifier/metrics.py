"""Metrics with no third-party dependency beyond numpy, so the gate can be audited line by line."""

import math
from collections.abc import Sequence

import numpy as np


def wilson_interval(k: int, n: int, z: float = 1.959963984540054) -> tuple[float, float]:
    """Wilson score interval for k successes in n trials (95% by default)."""
    if n == 0:
        return (0.0, 1.0)
    p = k / n
    denom = 1 + z * z / n
    centre = (p + z * z / (2 * n)) / denom
    half = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / denom
    lo = 0.0 if k == 0 else max(0.0, centre - half)
    hi = 1.0 if k == n else min(1.0, centre + half)
    return (lo, hi)


def per_class_prf(
    y_true: Sequence[str], y_pred: Sequence[str], labels: Sequence[str]
) -> dict[str, tuple[float, float, float, int]]:
    """label -> (precision, recall, f1, support). Undefined ratios are 0."""
    out: dict[str, tuple[float, float, float, int]] = {}
    for label in labels:
        tp = sum(1 for t, p in zip(y_true, y_pred, strict=True) if t == label and p == label)
        predicted = sum(1 for p in y_pred if p == label)
        support = sum(1 for t in y_true if t == label)
        precision = tp / predicted if predicted else 0.0
        recall = tp / support if support else 0.0
        f1 = 2 * precision * recall / (precision + recall) if precision + recall else 0.0
        out[label] = (precision, recall, f1, support)
    return out


def macro_f1(y_true: Sequence[str], y_pred: Sequence[str], labels: Sequence[str]) -> float:
    prf = per_class_prf(y_true, y_pred, labels)
    return sum(v[2] for v in prf.values()) / len(labels)


def cluster_bootstrap_recall(
    y_true: Sequence[str],
    y_pred: Sequence[str],
    clusters: Sequence[str],
    positive: str,
    n_boot: int = 2000,
    seed: int = 0,
) -> tuple[float, float]:
    """95% percentile interval for recall, resampling whole clusters (template phrasings) with replacement.

    Examples from one phrasing are near-duplicates, so the example-level Wilson interval is too narrow;
    this one treats each phrasing as the unit of evidence.
    """
    hits: dict[str, list[int]] = {}
    for t, p, c in zip(y_true, y_pred, clusters, strict=True):
        if t == positive:
            pair = hits.setdefault(c, [0, 0])
            pair[0] += int(p == positive)
            pair[1] += 1
    if not hits:
        return (0.0, 1.0)
    keys = sorted(hits)
    tp = np.array([hits[k][0] for k in keys], dtype=np.float64)
    n = np.array([hits[k][1] for k in keys], dtype=np.float64)
    rng = np.random.default_rng(seed)
    idx = rng.integers(0, len(keys), size=(n_boot, len(keys)))
    recalls = tp[idx].sum(axis=1) / n[idx].sum(axis=1)
    return (float(np.percentile(recalls, 2.5)), float(np.percentile(recalls, 97.5)))


def expected_calibration_error(
    confidences: Sequence[float] | np.ndarray, correct: Sequence[bool] | np.ndarray, n_bins: int = 10
) -> float:
    conf = np.asarray(confidences, dtype=np.float64)
    hit = np.asarray(correct, dtype=np.float64)
    bins = np.minimum((conf * n_bins).astype(int), n_bins - 1)
    total = 0.0
    for b in range(n_bins):
        mask = bins == b
        if mask.any():
            total += mask.sum() / len(conf) * abs(hit[mask].mean() - conf[mask].mean())
    return float(total)
