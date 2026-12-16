import json
from collections import Counter
from pathlib import Path

from nlp_classifier.data.families import FAMILIES
from nlp_classifier.data.generate import assign_splits, build_examples, check_frozen, validate
from nlp_classifier.labels import GATED_LANGUAGES, LANGUAGES, SENSITIVITY_LEVELS


def test_families_and_frames_are_complete() -> None:
    validate()
    for family in FAMILIES:
        for lang in GATED_LANGUAGES:
            assert len(family.phrases[lang]) == 2, (family.id, lang)


def test_every_family_is_in_exactly_one_split() -> None:
    splits = assign_splits()
    assert set(splits) == {f.id for f in FAMILIES}
    by_split: dict[str, set[str]] = {}
    for example in build_examples():
        by_split.setdefault(example.split, set()).add(example.family)
    assert by_split["train"].isdisjoint(by_split["test"])
    assert by_split["train"].isdisjoint(by_split["val"])
    assert by_split["val"].isdisjoint(by_split["test"])


def test_split_is_stratified_by_sensitivity() -> None:
    splits = assign_splits()
    for level in SENSITIVITY_LEVELS:
        counts = Counter(splits[f.id] for f in FAMILIES if f.sensitivity == level)
        assert counts["test"] >= 4 and counts["val"] >= 2 and counts["train"] >= 10, (level, counts)


def test_generation_is_deterministic() -> None:
    first, second = build_examples(), build_examples()
    assert first == second


def test_no_unfilled_slots() -> None:
    for example in build_examples():
        assert "{" not in example.text and "}" not in example.text, example


def test_frozen_test_split_is_intact_and_held_out(worker_dir: Path) -> None:
    frozen = check_frozen(worker_dir / "data")
    assert len(frozen) == 2160
    assert {e.split for e in frozen} == {"test"}
    assert {e.lang for e in frozen} == set(LANGUAGES)
    train_families = {f for f, s in assign_splits().items() if s != "test"}
    assert train_families.isdisjoint({e.family for e in frozen})


def test_frozen_split_has_enough_restricted_per_gated_language(worker_dir: Path) -> None:
    rows = [json.loads(line) for line in (worker_dir / "data/test_frozen.jsonl").open(encoding="utf-8")]
    counts = Counter(r["lang"] for r in rows if r["sensitivity"] == "restricted")
    assert all(counts[lang] >= 100 for lang in GATED_LANGUAGES), counts
