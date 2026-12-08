import math

from nlp_classifier.metrics import (
    cluster_bootstrap_recall,
    expected_calibration_error,
    macro_f1,
    per_class_prf,
    wilson_interval,
)


def test_wilson_matches_the_reference_value() -> None:
    lo, hi = wilson_interval(95, 100)
    assert math.isclose(lo, 0.8883, abs_tol=1e-3) and math.isclose(hi, 0.9785, abs_tol=1e-3)


def test_wilson_edges() -> None:
    assert wilson_interval(0, 0) == (0.0, 1.0)
    lo, hi = wilson_interval(10, 10)
    assert hi == 1.0 and 0.6 < lo < 0.8


def test_per_class_prf_and_macro_f1() -> None:
    y_true = ["a", "a", "b", "b", "c"]
    y_pred = ["a", "b", "b", "b", "a"]
    prf = per_class_prf(y_true, y_pred, ["a", "b", "c"])
    assert prf["a"] == (0.5, 0.5, 0.5, 2)
    p, r, f, s = prf["b"]
    assert (p, r, s) == (2 / 3, 1.0, 2) and math.isclose(f, 0.8)
    assert prf["c"] == (0.0, 0.0, 0.0, 1)
    assert math.isclose(macro_f1(y_true, y_pred, ["a", "b", "c"]), (0.5 + 0.8 + 0.0) / 3)


def test_precision_with_no_predictions_is_zero() -> None:
    assert per_class_prf(["a"], ["b"], ["a", "b"])["b"][0] == 0.0


def test_cluster_bootstrap_is_seeded_and_bounded() -> None:
    y_true = ["r"] * 40 + ["p"] * 10
    y_pred = ["r"] * 36 + ["p"] * 4 + ["p"] * 10
    clusters = [f"c{i // 5}" for i in range(50)]
    first = cluster_bootstrap_recall(y_true, y_pred, clusters, "r", n_boot=500, seed=7)
    assert first == cluster_bootstrap_recall(y_true, y_pred, clusters, "r", n_boot=500, seed=7)
    assert 0.0 <= first[0] <= 0.9 <= first[1] <= 1.0


def test_ece_is_zero_when_confidence_equals_accuracy() -> None:
    assert expected_calibration_error([1.0, 1.0, 0.0001], [True, True, False]) < 1e-3
    assert math.isclose(expected_calibration_error([0.9] * 10, [False] * 10), 0.9, abs_tol=1e-9)
