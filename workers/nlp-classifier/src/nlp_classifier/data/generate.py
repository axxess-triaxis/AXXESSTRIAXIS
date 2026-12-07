"""Build the synthetic dataset and split it by template family.

    python -m nlp_classifier.data.generate --out data            # write train/val, check the frozen test
    python -m nlp_classifier.data.generate --out data --freeze   # (once) write and freeze the test split

Every example is one family phrase placed in one task frame. The split is decided per family from a
SHA-256 of its id, stratified by sensitivity, so it does not depend on list order and no family is in
two splits. The test split was frozen before any training code existed; `check_frozen` refuses to run
if the committed file no longer matches its recorded hash.
"""

import argparse
import hashlib
import json
import sys
from collections import defaultdict
from dataclasses import asdict, dataclass
from pathlib import Path

from nlp_classifier.data.families import FAMILIES, Family
from nlp_classifier.data.frames import FRAMES, NAMES
from nlp_classifier.labels import LANGUAGES, SENSITIVITY_LEVELS, TASK_CATEGORIES

TEST_FRACTION = 0.25
VAL_FRACTION = 0.15
FROZEN_TEST = "test_frozen.jsonl"
FROZEN_HASH = "test_frozen.sha256"


@dataclass(frozen=True)
class Example:
    id: str
    text: str
    lang: str
    sensitivity: str
    category: str
    family: str
    phrase: int
    split: str


def _digest(*parts: str) -> str:
    return hashlib.sha256("|".join(parts).encode("utf-8")).hexdigest()


def assign_splits(families: tuple[Family, ...] = FAMILIES) -> dict[str, str]:
    """Family id -> "train" | "val" | "test", stratified by sensitivity, order-independent."""
    by_level: dict[str, list[str]] = defaultdict(list)
    for family in families:
        by_level[family.sensitivity].append(family.id)
    splits: dict[str, str] = {}
    for ids in by_level.values():
        ordered = sorted(ids, key=lambda fid: _digest("split-v1", fid))
        n_test = round(len(ordered) * TEST_FRACTION)
        n_val = round(len(ordered) * VAL_FRACTION)
        for i, fid in enumerate(ordered):
            splits[fid] = "test" if i < n_test else "val" if i < n_test + n_val else "train"
    return splits


def build_examples(families: tuple[Family, ...] = FAMILIES) -> list[Example]:
    splits = assign_splits(families)
    examples: list[Example] = []
    for family in families:
        for lang in LANGUAGES:
            for p_idx, phrase in enumerate(family.phrases[lang]):
                for category in TASK_CATEGORIES:
                    key = _digest(family.id, lang, str(p_idx), category)
                    names = NAMES[lang]
                    obj = phrase.replace("{name}", names[int(key[:8], 16) % len(names)])
                    text = FRAMES[lang][category].replace("{obj}", obj)
                    examples.append(
                        Example(
                            id=key[:16],
                            text=text,
                            lang=lang,
                            sensitivity=family.sensitivity,
                            category=category,
                            family=family.id,
                            phrase=p_idx,
                            split=splits[family.id],
                        )
                    )
    return examples


def validate(families: tuple[Family, ...] = FAMILIES) -> None:
    ids = [f.id for f in families]
    if len(ids) != len(set(ids)):
        raise ValueError("duplicate family id")
    for family in families:
        if family.sensitivity not in SENSITIVITY_LEVELS:
            raise ValueError(f"{family.id}: unknown sensitivity {family.sensitivity}")
        for lang in LANGUAGES:
            if not family.phrases.get(lang):
                raise ValueError(f"{family.id}: no phrase for {lang}")
    for lang in LANGUAGES:
        if set(FRAMES[lang]) != set(TASK_CATEGORIES):
            raise ValueError(f"frames for {lang} do not cover every category")
        if any("{obj}" not in frame for frame in FRAMES[lang].values()):
            raise ValueError(f"a {lang} frame has no {{obj}} slot")


def to_jsonl(examples: list[Example]) -> str:
    return "".join(json.dumps(asdict(e), ensure_ascii=False, sort_keys=True) + "\n" for e in examples)


def read_jsonl(path: Path) -> list[Example]:
    with path.open(encoding="utf-8") as handle:
        return [Example(**json.loads(line)) for line in handle if line.strip()]


def sha256_file(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def check_frozen(data_dir: Path) -> list[Example]:
    """Return the frozen test split, or raise if it was edited after freezing."""
    path, hash_path = data_dir / FROZEN_TEST, data_dir / FROZEN_HASH
    recorded = hash_path.read_text(encoding="utf-8").split()[0]
    actual = sha256_file(path)
    if actual != recorded:
        raise RuntimeError(f"frozen test split changed: recorded {recorded}, found {actual}")
    return read_jsonl(path)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, default=Path("data"))
    parser.add_argument("--freeze", action="store_true", help="write the frozen test split (first time only)")
    args = parser.parse_args(argv)

    validate()
    examples = build_examples()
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
    frozen = check_frozen(out)
    if [e.id for e in frozen] != [e.id for e in test]:
        print(
            "warning: generator output differs from the frozen test split; the frozen file is used",
            file=sys.stderr,
        )
    test_families = {e.family for e in frozen}

    for split in ("train", "val"):
        rows = [e for e in examples if e.split == split and e.family not in test_families]
        (generated / f"{split}.jsonl").write_bytes(to_jsonl(rows).encode("utf-8"))
    counts: dict[str, int] = defaultdict(int)
    for e in examples:
        counts[e.split] += 1
    print(json.dumps({"families": len(FAMILIES), "examples": len(examples), **counts}, sort_keys=True))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
