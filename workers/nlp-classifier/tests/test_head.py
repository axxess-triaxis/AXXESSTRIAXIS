"""The exported ONNX head computes exactly softmax((x W^T + b) / T)."""

from pathlib import Path

import numpy as np
import pytest

pytest.importorskip("onnx")
ort = pytest.importorskip("onnxruntime")

from nlp_classifier.model.head import save_head, softmax_probs  # noqa: E402


def test_onnx_head_matches_numpy(tmp_path: Path) -> None:
    rng = np.random.default_rng(0)
    weight, bias = rng.normal(size=(4, 384)), rng.normal(size=4)
    x = rng.normal(size=(5, 384)).astype(np.float32)
    save_head(tmp_path / "head.onnx", weight, bias, 1.7)
    session = ort.InferenceSession(str(tmp_path / "head.onnx"), providers=["CPUExecutionProvider"])
    got = session.run(None, {"embedding": x})[0]
    want = softmax_probs(x.astype(np.float64), weight, bias, 1.7)
    assert np.allclose(got, want, atol=1e-5)
    assert np.allclose(got.sum(axis=1), 1.0, atol=1e-6)
