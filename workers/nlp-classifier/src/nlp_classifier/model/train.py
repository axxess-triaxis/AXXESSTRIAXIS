"""Train baseline 2: logistic regression on frozen int8 e5 embeddings.

    python -m nlp_classifier.model.train

Reads only the train and validation splits (regenerated from source; test families excluded). All
choices (C, temperature, restricted threshold) are made on validation, as `targets.json` prescribes,
before evaluate.py reads the frozen test split.
"""

import argparse
import json
from pathlib import Path

import numpy as np
from scipy.optimize import minimize_scalar
from sklearn.linear_model import LogisticRegression

from nlp_classifier.data.generate import Example, read_jsonl
from nlp_classifier.decision import choose_threshold, predict_labels
from nlp_classifier.labels import GATED_LANGUAGES, SENSITIVITY_LEVELS, TASK_CATEGORIES
from nlp_classifier.metrics import macro_f1
from nlp_classifier.model.encoder import Encoder
from nlp_classifier.model.head import save_head, softmax_probs
from nlp_classifier.model.paths import CACHE_DIR, add_dir_args, worker_path

C_GRID = (0.1, 1.0, 10.0)
VAL_MIN_RECALL = 0.97


def embed_split(encoder: Encoder, name: str, rows: list[Example], cache_dir: Path = CACHE_DIR) -> np.ndarray:
    cache_dir = worker_path(cache_dir)
    cache_dir.mkdir(parents=True, exist_ok=True)
    cache = cache_dir / f"{name}.npy"
    ids_file = cache_dir / f"{name}.ids.json"
    ids = [r.id for r in rows]
    if cache.exists() and ids_file.exists() and json.loads(ids_file.read_text(encoding="utf-8")) == ids:
        return np.asarray(np.load(cache))
    vectors = encoder.encode([r.text for r in rows])
    np.save(cache, vectors)
    ids_file.write_text(json.dumps(ids), encoding="utf-8")
    return vectors


def fit(x: np.ndarray, y: np.ndarray, c: float) -> LogisticRegression:
    model = LogisticRegression(C=c, class_weight="balanced", max_iter=5000, random_state=0)
    model.fit(x, y)
    return model


def _weights(model: LogisticRegression, n_classes: int) -> tuple[np.ndarray, np.ndarray]:
    if list(model.classes_) != list(range(n_classes)):
        raise RuntimeError(f"classes out of order: {model.classes_}")
    return np.asarray(model.coef_, dtype=np.float64), np.asarray(model.intercept_, dtype=np.float64)


def fit_temperature(logits: np.ndarray, y: np.ndarray) -> float:
    def nll(t: float) -> float:
        scaled = logits / t
        scaled = scaled - scaled.max(axis=1, keepdims=True)
        log_probs = scaled - np.log(np.exp(scaled).sum(axis=1, keepdims=True))
        return float(-log_probs[np.arange(len(y)), y].mean())

    result = minimize_scalar(nll, bounds=(0.05, 20.0), method="bounded")
    return float(result.x)


def gated_macro_f1(y_true: list[str], y_pred: list[str], langs: list[str]) -> float:
    scores = []
    for lang in GATED_LANGUAGES:
        idx = [i for i, g in enumerate(langs) if g == lang]
        scores.append(macro_f1([y_true[i] for i in idx], [y_pred[i] for i in idx], SENSITIVITY_LEVELS))
    return float(np.mean(scores))


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    add_dir_args(parser)
    args = parser.parse_args(argv)
    head_dir = worker_path(args.head_dir)
    head_dir.mkdir(parents=True, exist_ok=True)
    data = worker_path(args.data_dir)
    targets = json.loads(worker_path(args.targets).read_text(encoding="utf-8"))
    train = read_jsonl(data / "generated/train.jsonl")
    val = read_jsonl(data / "generated/val.jsonl")
    frozen_families = {
        json.loads(line)["family"] for line in (data / "test_frozen.jsonl").open(encoding="utf-8")
    }
    if frozen_families & {r.family for r in [*train, *val]}:
        raise RuntimeError("a frozen test family leaked into train or validation")

    encoder_dir = worker_path(args.encoder_dir)
    encoder = Encoder(encoder_dir / "model_int8.onnx", encoder_dir / "tokenizer.json")
    x_train = embed_split(encoder, "train", train, args.cache_dir)
    x_val = embed_split(encoder, "val", val, args.cache_dir)
    y_train = np.array([SENSITIVITY_LEVELS.index(r.sensitivity) for r in train])
    y_val = np.array([SENSITIVITY_LEVELS.index(r.sensitivity) for r in val])
    val_true = [r.sensitivity for r in val]
    val_langs = [r.lang for r in val]

    selection = {}
    for c in C_GRID:
        candidate = fit(x_train, y_train, c)
        pred = [SENSITIVITY_LEVELS[i] for i in candidate.predict(x_val)]
        selection[c] = gated_macro_f1(val_true, pred, val_langs)
    best_c = max(C_GRID, key=lambda c: (selection[c], -c))
    model = fit(x_train, y_train, best_c)
    weight, bias = _weights(model, len(SENSITIVITY_LEVELS))
    temperature = fit_temperature(x_val @ weight.T + bias, y_val)
    val_probs = softmax_probs(x_val, weight, bias, temperature)
    threshold = choose_threshold(val_probs, val_true, val_langs, targets["gated_languages"], VAL_MIN_RECALL)
    val_pred = predict_labels(val_probs, threshold)

    # Task category head: report-only, same embeddings, argmax.
    y_cat = np.array([TASK_CATEGORIES.index(r.category) for r in train])
    cat_model = fit(x_train, y_cat, best_c)
    cat_w, cat_b = _weights(cat_model, len(TASK_CATEGORIES))

    save_head(head_dir / "sensitivity_head.onnx", weight, bias, temperature)
    save_head(head_dir / "category_head.onnx", cat_w, cat_b, 1.0)
    np.savez(head_dir / "heads.npz", weight=weight, bias=bias, cat_weight=cat_w, cat_bias=cat_b)
    meta = {
        "C": best_c,
        "C_selection_val_gated_macro_f1": {str(k): v for k, v in selection.items()},
        "temperature": temperature,
        "restricted_threshold": threshold,
        "val_gated_macro_f1": gated_macro_f1(val_true, val_pred, val_langs),
        "n_train": len(train),
        "n_val": len(val),
        "sensitivity_classes": list(SENSITIVITY_LEVELS),
        "category_classes": list(TASK_CATEGORIES),
    }
    (head_dir / "head.json").write_text(json.dumps(meta, indent=2), encoding="utf-8")
    print(json.dumps(meta, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
