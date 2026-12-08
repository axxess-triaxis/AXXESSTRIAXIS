"""Download the pinned e5 ONNX encoder and quantise it to int8 (dynamic, weights QInt8).

python -m nlp_classifier.model.fetch
"""

import hashlib
import json
import shutil
from pathlib import Path

from huggingface_hub import hf_hub_download
from onnxruntime.quantization import QuantType, quantize_dynamic

from nlp_classifier.model.paths import ENCODER_DIR, INT8_MODEL, MODEL_ID, MODEL_REVISION, TOKENIZER


def _sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1 << 20), b""):
            digest.update(chunk)
    return digest.hexdigest()


def main() -> int:
    ENCODER_DIR.mkdir(parents=True, exist_ok=True)
    fp32 = Path(hf_hub_download(MODEL_ID, "onnx/model.onnx", revision=MODEL_REVISION))
    tokenizer = Path(hf_hub_download(MODEL_ID, "onnx/tokenizer.json", revision=MODEL_REVISION))
    shutil.copyfile(tokenizer, TOKENIZER)
    quantize_dynamic(str(fp32), str(INT8_MODEL), weight_type=QuantType.QInt8)
    manifest = {
        "model_id": MODEL_ID,
        "revision": MODEL_REVISION,
        "fp32_sha256": _sha256(fp32),
        "fp32_bytes": fp32.stat().st_size,
        "int8_sha256": _sha256(INT8_MODEL),
        "int8_bytes": INT8_MODEL.stat().st_size,
        "tokenizer_sha256": _sha256(TOKENIZER),
        "quantisation": "onnxruntime quantize_dynamic, weight_type=QInt8",
    }
    (ENCODER_DIR / "manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print(json.dumps(manifest, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
