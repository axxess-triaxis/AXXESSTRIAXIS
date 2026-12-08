"""Pick the v2 candidate on validation only (FINETUNE_V2.md), before the test split is read.

    python -m nlp_classifier.model.select A=artifacts/v2/baseline/head B=artifacts/v2/ft/head

Each argument is NAME=HEAD_DIR. The candidate with the highest validation gated-language sensitivity
macro F1 (after its validation-chosen restricted threshold, `val_gated_macro_f1` in head.json) wins; a
tie goes to the earlier argument, the simpler model. Prints the winner's name; the gate applies to it.
"""

import json
import sys
from pathlib import Path


def select(candidates: list[tuple[str, Path]]) -> str:
    scores = {
        name: float(json.loads((head / "head.json").read_text(encoding="utf-8"))["val_gated_macro_f1"])
        for name, head in candidates
    }
    best = candidates[0][0]
    for name, _ in candidates[1:]:
        if scores[name] > scores[best]:
            best = name
    print(json.dumps({"val_gated_macro_f1": scores, "selected": best}), file=sys.stderr)
    return best


def main(argv: list[str] | None = None) -> int:
    args = sys.argv[1:] if argv is None else argv
    if len(args) < 2 or any("=" not in a for a in args):
        print(__doc__, file=sys.stderr)
        return 2
    candidates = [(a.split("=", 1)[0], Path(a.split("=", 1)[1])) for a in args]
    print(select(candidates))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
