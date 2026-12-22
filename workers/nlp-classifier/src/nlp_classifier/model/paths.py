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


def worker_path(value: str | Path) -> Path:
    """Resolve a command-line path and refuse one outside the worker directory.

    The pipeline only ever reads and writes under workers/nlp-classifier (data/, artifacts/, reports/,
    targets*.json), so a path that resolves elsewhere, through `..` or a symlink, is a mistake or an
    attempt to read or overwrite something else.
    """
    resolved = Path(value).resolve()
    if not resolved.is_relative_to(WORKER):
        raise ValueError(f"{value!s} is outside {WORKER}")
    return resolved


def _worker_path_arg(value: str) -> Path:
    try:
        return worker_path(value)
    except ValueError as e:
        raise argparse.ArgumentTypeError(str(e)) from None


def add_dir_args(parser: argparse.ArgumentParser, reports: bool = False) -> None:
    """--encoder-dir/--head-dir/--cache-dir (and --reports-dir): baseline defaults, fine-tune overrides.

    --data-dir and --targets default to dataset v1 (data/, targets.json); v2 passes data/v2 and
    targets_v2.json.
    """
    parser.add_argument("--data-dir", type=_worker_path_arg, default=DATA)
    parser.add_argument("--targets", type=_worker_path_arg, default=TARGETS)
    parser.add_argument("--encoder-dir", type=_worker_path_arg, default=ENCODER_DIR)
    parser.add_argument("--head-dir", type=_worker_path_arg, default=HEAD_DIR)
    parser.add_argument("--cache-dir", type=_worker_path_arg, default=CACHE_DIR)
    if reports:
        parser.add_argument("--reports-dir", type=_worker_path_arg, default=REPORTS)
