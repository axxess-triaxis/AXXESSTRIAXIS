"""Where the pipeline reads and writes. Everything under artifacts/ is regenerated, never committed."""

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
