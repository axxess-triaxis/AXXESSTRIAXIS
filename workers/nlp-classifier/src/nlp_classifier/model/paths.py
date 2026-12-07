"""Where the pipeline reads and writes. Everything under artifacts/ is regenerated, never committed."""

import argparse
from pathlib import Path

WORKER = Path(__file__).resolve().parents[3]
DATA = WORKER / "data"
ARTIFACTS = WORKER / "artifacts"
ENCODER_DIR = ARTIFACTS / "encoder"
HEAD_DIR = ARTIFACTS / "head"
CACHE_DIR = ARTIFACTS / "embeddings"
REPORTS = WORKER / "reports"
TARGETS = WORKER / "targets.json"

MODEL_ID = "intfloat/multilingual-e5-small"
# Pinned Hub revision (2026-12-07); the encoder is downloaded from it and quantised in CI.
MODEL_REVISION = "614241f622f53c4eeff9890bdc4f31cfecc418b3"
INT8_MODEL = ENCODER_DIR / "model_int8.onnx"
TOKENIZER = ENCODER_DIR / "tokenizer.json"


FINETUNED = ARTIFACTS / "finetuned"


def add_dir_args(parser: argparse.ArgumentParser, reports: bool = False) -> None:
    """--encoder-dir/--head-dir/--cache-dir (and --reports-dir): baseline defaults, fine-tune overrides.

    --data-dir and --targets default to dataset v1 (data/, targets.json); v2 passes data/v2 and
    targets_v2.json.
    """
    parser.add_argument("--data-dir", type=Path, default=DATA)
    parser.add_argument("--targets", type=Path, default=TARGETS)
    parser.add_argument("--encoder-dir", type=Path, default=ENCODER_DIR)
    parser.add_argument("--head-dir", type=Path, default=HEAD_DIR)
    parser.add_argument("--cache-dir", type=Path, default=CACHE_DIR)
    if reports:
        parser.add_argument("--reports-dir", type=Path, default=REPORTS)
