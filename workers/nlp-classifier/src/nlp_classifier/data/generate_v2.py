"""Build the v2 dataset: new test topics and held-out request wording.

    python -m nlp_classifier.data.generate_v2 --out data/v2           # train/val; check the frozen test
    python -m nlp_classifier.data.generate_v2 --out data/v2 --freeze  # once: write, freeze test

Why v2 exists (FINETUNE.md, DATASET_CARD.md): both v1 models missed on 6 restricted test topics. v1's
test split was read during error analysis, so it is burned; v2 measures on topics nobody has seen.

- Test: only the 96 new families (families_v2.py), 12 restricted, 6 confidential, 6 internal and
  6 public, chosen per sensitivity level by a SHA-256 of the family id ("split-v2"). Test prompts use
  the held-out frame set B, so training never sees their wording.
- Validation: 8 restricted and 4 of each other level from the new families, plus the v1 validation
  families (30 families, 12 restricted).
- Train: every other family, including the v1 test families, with frame set A.

Frozen before any v2 training or scoring code exists. `check_frozen` refuses an edited file.
"""

import argparse
import csv
import io
import json
import sys
from collections import defaultdict
from pathlib import Path
from typing import Final

from nlp_classifier.data.families import FAMILIES, Family
from nlp_classifier.data.families_v2 import FAMILIES_V2
from nlp_classifier.data.frames import FRAMES, FRAMES_B, NAMES
from nlp_classifier.data.generate import (
    FROZEN_HASH,
    FROZEN_TEST,
    Example,
    _digest,
    assign_splits,
    check_frozen,
    sha256_file,
    to_jsonl,
    validate,
)
from nlp_classifier.labels import AWAITING_NATIVE_REVIEW, LANGUAGES, SENSITIVITY_LEVELS, TASK_CATEGORIES

SPLIT_DIGEST: Final = "split-v2"
# Families per sensitivity level drawn from FAMILIES_V2 into test and validation; the rest train.
TEST_PER_LEVEL: Final = {"restricted": 12, "confidential": 6, "internal": 6, "public": 6}
VAL_PER_LEVEL: Final = {"restricted": 8, "confidential": 4, "internal": 4, "public": 4}
REVIEW_SHEET: Final = "review_sheet.csv"


def assign_splits_v2() -> dict[str, str]:
    """Family id -> split, for v1 and v2 families together. Order-independent."""
    splits: dict[str, str] = {}
    by_level: dict[str, list[str]] = defaultdict(list)
    for family in FAMILIES_V2:
        by_level[family.sensitivity].append(family.id)
    for level, ids in by_level.items():
        ordered = sorted(ids, key=lambda fid: _digest(SPLIT_DIGEST, fid))
        n_test, n_val = TEST_PER_LEVEL[level], VAL_PER_LEVEL[level]
        for i, fid in enumerate(ordered):
            splits[fid] = "test" if i < n_test else "val" if i < n_test + n_val else "train"
    for fid, v1_split in assign_splits(FAMILIES).items():
        splits[fid] = "val" if v1_split == "val" else "train"
    return splits


def all_families() -> tuple[Family, ...]:
    return (*FAMILIES, *FAMILIES_V2)


def build_examples_v2() -> list[Example]:
    splits = assign_splits_v2()
    examples: list[Example] = []
    for family in all_families():
        split = splits[family.id]
        frame_set, frames = ("B", FRAMES_B) if split == "test" else ("A", FRAMES)
        for lang in LANGUAGES:
            for p_idx, phrase in enumerate(family.phrases[lang]):
                for category in TASK_CATEGORIES:
                    key = _digest("v2", frame_set, family.id, lang, str(p_idx), category)
                    names = NAMES[lang]
                    obj = phrase.replace("{name}", names[int(key[:8], 16) % len(names)])
                    examples.append(
                        Example(
                            id=key[:16],
                            text=frames[lang][category].replace("{obj}", obj),
                            lang=lang,
                            sensitivity=family.sensitivity,
                            category=category,
                            family=family.id,
                            phrase=p_idx,
                            split=split,
                        )
                    )
    return examples


def validate_v2() -> None:
    validate(all_families())
    for family in FAMILIES_V2:
        if not family.id.startswith(family.sensitivity[0] + "2_"):
            raise ValueError(f"{family.id}: id prefix does not match {family.sensitivity}")
    for level in SENSITIVITY_LEVELS:
        n = sum(f.sensitivity == level for f in FAMILIES_V2)
        if n < TEST_PER_LEVEL[level] + VAL_PER_LEVEL[level] + 1:
            raise ValueError(f"too few v2 {level} families ({n}) for the split")
    for lang in LANGUAGES:
        if set(FRAMES_B[lang]) != set(TASK_CATEGORIES):
            raise ValueError(f"frame set B for {lang} does not cover every category")
        if any("{obj}" not in frame for frame in FRAMES_B[lang].values()):
            raise ValueError(f"a {lang} frame in set B has no {{obj}} slot")
        if set(FRAMES_B[lang].values()) & set(FRAMES[lang].values()):
            raise ValueError(f"frame sets A and B share a {lang} frame")


def review_sheet() -> str:
    """CSV of every v2 phrase and frame-B frame in the languages awaiting native review."""
    langs = [lang for lang in LANGUAGES if lang in AWAITING_NATIVE_REVIEW]
    out = io.StringIO()
    writer = csv.writer(out, lineterminator="\n")
    writer.writerow(["kind", "id", "label", "en", *langs, "ok (y/n)", "corrections", "notes"])
    for family in FAMILIES_V2:
        row = [family.phrases[lang][0] for lang in langs]
        writer.writerow(["family", family.id, family.sensitivity, family.phrases["en"][0], *row, "", "", ""])
    for category in TASK_CATEGORIES:
        row = [FRAMES_B[lang][category] for lang in langs]
        writer.writerow(["frame_b", category, category, FRAMES_B["en"][category], *row, "", "", ""])
    return out.getvalue()


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, default=Path("data/v2"))
    parser.add_argument("--freeze", action="store_true", help="write the frozen test split (first time only)")
    args = parser.parse_args(argv)

    validate_v2()
    examples = build_examples_v2()
    out: Path = args.out
    generated = out / "generated"
    generated.mkdir(parents=True, exist_ok=True)
    test = [e for e in examples if e.split == "test"]

    if args.freeze:
        if (out / FROZEN_TEST).exists():
            print("refusing to overwrite an existing frozen test split", file=sys.stderr)
            return 1
        (out / FROZEN_TEST).write_bytes(to_jsonl(test).encode("utf-8"))
        (out / FROZEN_HASH).write_text(f"{sha256_file(out / FROZEN_TEST)}  {FROZEN_TEST}\n", encoding="utf-8")
        (out / REVIEW_SHEET).write_bytes(review_sheet().encode("utf-8"))
    frozen = check_frozen(out)
    if [e.id for e in frozen] != [e.id for e in test]:
        print(
            "warning: generator output differs from the frozen test split; the frozen file is used",
            file=sys.stderr,
        )
    test_families = {e.family for e in frozen}

    counts: dict[str, int] = defaultdict(int)
    for split in ("train", "val"):
        rows = [e for e in examples if e.split == split and e.family not in test_families]
        counts[split] = len(rows)
        (generated / f"{split}.jsonl").write_bytes(to_jsonl(rows).encode("utf-8"))
    counts["test"] = len(frozen)
    split_of = assign_splits_v2().values()
    families = {split: sum(s == split for s in split_of) for split in ("train", "val", "test")}
    print(json.dumps({"examples": counts, "families": families}, sort_keys=True))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
