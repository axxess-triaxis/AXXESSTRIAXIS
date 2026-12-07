"""Fine-tune the e5 encoder on the train split, then export it as an int8 ONNX encoder.

    python -m nlp_classifier.model.finetune --out artifacts/finetuned/encoder

Implements FINETUNE.md exactly (recipe fixed before this ran). Reads train and validation only. The
output directory has the same layout as the baseline encoder (model_int8.onnx, tokenizer.json,
manifest.json), so the unchanged train.py and evaluate.py build and score the shipped head on it.
"""

import argparse
import copy
import hashlib
import json
import math
import os
import random
import shutil
import time
from pathlib import Path
from typing import Any

import numpy as np
import torch
from onnxruntime.quantization import QuantType, quantize_dynamic
from transformers import AutoModel, AutoTokenizer, get_linear_schedule_with_warmup

from nlp_classifier.data.generate import Example, read_jsonl
from nlp_classifier.labels import GATED_LANGUAGES, SENSITIVITY_LEVELS
from nlp_classifier.metrics import macro_f1
from nlp_classifier.model.encoder import MAX_TOKENS, PREFIX
from nlp_classifier.model.paths import DATA, FINETUNED, MODEL_ID, MODEL_REVISION, TOKENIZER

SEED = 0
BATCH = 32
MAX_EPOCHS = 4
LR_ENCODER = 3e-5
LR_HEAD = 1e-3
WEIGHT_DECAY = 0.01
WARMUP_FRACTION = 0.1


class Classifier(torch.nn.Module):
    def __init__(self, encoder: Any, n_classes: int) -> None:
        super().__init__()
        self.encoder = encoder
        self.head = torch.nn.Linear(encoder.config.hidden_size, n_classes)

    def pooled(self, input_ids: torch.Tensor, attention_mask: torch.Tensor) -> torch.Tensor:
        hidden = self.encoder(input_ids=input_ids, attention_mask=attention_mask).last_hidden_state
        weights = attention_mask.unsqueeze(-1).to(hidden.dtype)
        return (hidden * weights).sum(dim=1) / weights.sum(dim=1).clamp(min=1e-9)

    def forward(self, input_ids: torch.Tensor, attention_mask: torch.Tensor) -> torch.Tensor:
        out: torch.Tensor = self.head(self.pooled(input_ids, attention_mask))
        return out


class HiddenStates(torch.nn.Module):
    """Export wrapper: the same input/output contract as the baseline ONNX encoder."""

    def __init__(self, encoder: Any) -> None:
        super().__init__()
        self.encoder = encoder

    def forward(self, input_ids: torch.Tensor, attention_mask: torch.Tensor) -> torch.Tensor:
        out: torch.Tensor = self.encoder(input_ids=input_ids, attention_mask=attention_mask).last_hidden_state
        return out


def _seed() -> None:
    random.seed(SEED)
    np.random.seed(SEED)
    torch.manual_seed(SEED)


def _batches(tokenizer: Any, rows: list[Example], order: list[int]) -> Any:
    for start in range(0, len(order), BATCH):
        idx = order[start : start + BATCH]
        enc = tokenizer(
            [PREFIX + rows[i].text for i in idx],
            padding=True,
            truncation=True,
            max_length=MAX_TOKENS,
            return_tensors="pt",
        )
        labels = torch.tensor([SENSITIVITY_LEVELS.index(rows[i].sensitivity) for i in idx])
        yield enc["input_ids"], enc["attention_mask"], labels


def _val_score(model: Classifier, tokenizer: Any, val: list[Example]) -> float:
    model.eval()
    preds: list[str] = []
    with torch.no_grad():
        for ids, mask, _ in _batches(tokenizer, val, list(range(len(val)))):
            preds += [SENSITIVITY_LEVELS[int(i)] for i in model(ids, mask).argmax(dim=1)]
    scores = []
    for lang in GATED_LANGUAGES:
        idx = [i for i, r in enumerate(val) if r.lang == lang]
        scores.append(
            macro_f1([val[i].sensitivity for i in idx], [preds[i] for i in idx], SENSITIVITY_LEVELS)
        )
    return float(np.mean(scores))


def _export(encoder: Any, tokenizer: Any, path: Path) -> str:
    wrapper = HiddenStates(encoder).eval()
    sample = tokenizer([PREFIX + "export sample"], return_tensors="pt")
    inputs = (sample["input_ids"], sample["attention_mask"])
    try:
        torch.onnx.export(
            wrapper,
            inputs,
            str(path),
            input_names=["input_ids", "attention_mask"],
            output_names=["last_hidden_state"],
            dynamic_axes={"input_ids": {0: "batch", 1: "seq"}, "attention_mask": {0: "batch", 1: "seq"}},
            opset_version=17,
            dynamo=False,
        )
        return "torch.onnx.export (TorchScript)"
    except Exception as legacy_error:
        print(f"TorchScript export failed ({legacy_error!r}); trying the dynamo exporter")
        batch, seq = torch.export.Dim("batch"), torch.export.Dim("seq", max=512)
        program = torch.onnx.export(
            wrapper,
            inputs,
            input_names=["input_ids", "attention_mask"],
            output_names=["last_hidden_state"],
            dynamic_shapes=({0: batch, 1: seq}, {0: batch, 1: seq}),
            dynamo=True,
        )
        program.save(str(path), external_data=False)
        return "torch.onnx.export (dynamo)"


def _sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, default=FINETUNED / "encoder")
    args = parser.parse_args(argv)
    out: Path = args.out
    out.mkdir(parents=True, exist_ok=True)

    _seed()
    torch.set_num_threads(os.cpu_count() or 1)
    train = read_jsonl(DATA / "generated/train.jsonl")
    val = read_jsonl(DATA / "generated/val.jsonl")
    frozen = {json.loads(line)["family"] for line in (DATA / "test_frozen.jsonl").open(encoding="utf-8")}
    if frozen & {r.family for r in [*train, *val]}:
        raise RuntimeError("a frozen test family leaked into train or validation")

    tokenizer = AutoTokenizer.from_pretrained(MODEL_ID, revision=MODEL_REVISION)
    encoder = AutoModel.from_pretrained(MODEL_ID, revision=MODEL_REVISION, attn_implementation="eager")
    encoder.embeddings.word_embeddings.weight.requires_grad_(False)
    model = Classifier(encoder, len(SENSITIVITY_LEVELS))

    counts = np.bincount([SENSITIVITY_LEVELS.index(r.sensitivity) for r in train], minlength=4)
    class_weights = torch.tensor(len(train) / (4 * counts), dtype=torch.float32)
    loss_fn = torch.nn.CrossEntropyLoss(weight=class_weights)
    encoder_params = [p for p in model.encoder.parameters() if p.requires_grad]
    optimiser = torch.optim.AdamW(
        [{"params": encoder_params, "lr": LR_ENCODER}, {"params": model.head.parameters(), "lr": LR_HEAD}],
        weight_decay=WEIGHT_DECAY,
    )
    steps_per_epoch = math.ceil(len(train) / BATCH)
    total = steps_per_epoch * MAX_EPOCHS
    scheduler = get_linear_schedule_with_warmup(optimiser, int(WARMUP_FRACTION * total), total)

    rng = random.Random(SEED)
    history = []
    best_score, best_epoch, best_state = -1.0, 0, copy.deepcopy(model.encoder.state_dict())
    for epoch in range(1, MAX_EPOCHS + 1):
        model.train()
        order = list(range(len(train)))
        rng.shuffle(order)
        started, total_loss = time.time(), 0.0
        for ids, mask, labels in _batches(tokenizer, train, order):
            loss = loss_fn(model(ids, mask), labels)
            optimiser.zero_grad()
            loss.backward()
            torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
            optimiser.step()
            scheduler.step()
            total_loss += float(loss)
        score = _val_score(model, tokenizer, val)
        history.append(
            {
                "epoch": epoch,
                "train_loss": total_loss / steps_per_epoch,
                "val_gated_macro_f1": score,
                "seconds": round(time.time() - started, 1),
            }
        )
        print(json.dumps(history[-1]), flush=True)
        if score > best_score:
            best_score, best_epoch, best_state = score, epoch, copy.deepcopy(model.encoder.state_dict())

    model.encoder.load_state_dict(best_state)
    fp32 = out / "model_fp32.onnx"
    exporter = _export(model.encoder, tokenizer, fp32)
    quantize_dynamic(str(fp32), str(out / "model_int8.onnx"), weight_type=QuantType.QInt8)
    shutil.copyfile(TOKENIZER, out / "tokenizer.json")
    manifest = {
        "variant": "fine-tuned e5 (FINETUNE.md)",
        "model_id": MODEL_ID,
        "revision": MODEL_REVISION,
        "recipe": {
            "seed": SEED,
            "batch": BATCH,
            "max_epochs": MAX_EPOCHS,
            "lr_encoder": LR_ENCODER,
            "lr_head": LR_HEAD,
            "weight_decay": WEIGHT_DECAY,
            "warmup_fraction": WARMUP_FRACTION,
            "frozen": "word embeddings",
        },
        "history": history,
        "selected_epoch": best_epoch,
        "selected_val_gated_macro_f1": best_score,
        "exporter": exporter,
        "torch": torch.__version__,
        "int8_sha256": _sha256(out / "model_int8.onnx"),
        "int8_bytes": (out / "model_int8.onnx").stat().st_size,
        "quantisation": "onnxruntime quantize_dynamic, weight_type=QInt8",
    }
    fp32.unlink()
    (out / "model_fp32.onnx.data").unlink(missing_ok=True)
    (out / "manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print(json.dumps(manifest, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
