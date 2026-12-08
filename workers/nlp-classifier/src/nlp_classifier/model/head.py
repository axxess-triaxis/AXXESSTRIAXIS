"""The classifier head as a tiny ONNX graph: probs = softmax((x @ W.T + b) / T)."""

from pathlib import Path

import numpy as np
import onnx
from onnx import TensorProto, helper, numpy_helper


def softmax_probs(x: np.ndarray, weight: np.ndarray, bias: np.ndarray, temperature: float) -> np.ndarray:
    logits = (x @ weight.T + bias) / temperature
    logits = logits - logits.max(axis=1, keepdims=True)
    exp = np.exp(logits)
    return np.asarray(exp / exp.sum(axis=1, keepdims=True))


def build_head(weight: np.ndarray, bias: np.ndarray, temperature: float) -> onnx.ModelProto:
    n_classes, dim = weight.shape
    inits = [
        numpy_helper.from_array(weight.astype(np.float32), "W"),
        numpy_helper.from_array(bias.astype(np.float32), "b"),
        numpy_helper.from_array(np.array(temperature, dtype=np.float32), "T"),
    ]
    nodes = [
        helper.make_node("Gemm", ["embedding", "W", "b"], ["logits"], transB=1),
        helper.make_node("Div", ["logits", "T"], ["scaled"]),
        helper.make_node("Softmax", ["scaled"], ["probs"], axis=1),
    ]
    graph = helper.make_graph(
        nodes,
        "sensitivity_head",
        [helper.make_tensor_value_info("embedding", TensorProto.FLOAT, ["n", dim])],
        [helper.make_tensor_value_info("probs", TensorProto.FLOAT, ["n", n_classes])],
        initializer=inits,
    )
    model = helper.make_model(graph, opset_imports=[helper.make_opsetid("", 17)])
    model.ir_version = 8
    onnx.checker.check_model(model)
    return model


def save_head(path: Path, weight: np.ndarray, bias: np.ndarray, temperature: float) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    onnx.save(build_head(weight, bias, temperature), str(path))
