import csv
import io
import json
from collections import Counter
from pathlib import Path

from nlp_classifier.data.families import FAMILIES
from nlp_classifier.data.families_v2 import FAMILIES_V2
from nlp_classifier.data.frames import FRAMES, FRAMES_B
from nlp_classifier.data.generate import assign_splits, check_frozen, sha256_file
from nlp_classifier.data.generate_v2 import (
    TEST_PER_LEVEL,
    assign_splits_v2,
    build_examples_v2,
    review_sheet,
    validate_v2,
)
from nlp_classifier.labels import GATED_LANGUAGES, LANGUAGES, SENSITIVITY_LEVELS
from nlp_classifier.rules import CONFIDENTIAL_TERMS, INTERNAL_TERMS, SENSITIVE_TERMS


def test_v2_families_and_frames_are_complete() -> None:
    validate_v2()
    assert len(FAMILIES_V2) == 96
    assert not {f.id for f in FAMILIES} & {f.id for f in FAMILIES_V2}


def test_frames_carry_no_sensitivity_signal() -> None:
    terms = (*SENSITIVE_TERMS, *CONFIDENTIAL_TERMS, *INTERNAL_TERMS)
    for frames in (FRAMES, FRAMES_B):
        for lang, by_category in frames.items():
            for category, frame in by_category.items():
                assert not [t for t in terms if t in frame.lower()], (lang, category, frame)


def test_v2_test_split_has_only_new_families_and_frame_set_b() -> None:
    splits = assign_splits_v2()
    v1 = {f.id for f in FAMILIES}
    test = {fid for fid, split in splits.items() if split == "test"}
    assert test and test.isdisjoint(v1)
    for example in build_examples_v2():
        if example.split == "test":
            assert example.family in test
    counts = Counter(f.sensitivity for f in FAMILIES_V2 if splits[f.id] == "test")
    assert counts == Counter(TEST_PER_LEVEL)


def test_v1_test_families_never_reach_v2_test_or_validation() -> None:
    v1 = assign_splits(FAMILIES)
    v2 = assign_splits_v2()
    for fid, split in v1.items():
        assert v2[fid] == ("val" if split == "val" else "train"), fid


def test_v2_splits_are_disjoint_and_stratified() -> None:
    by_split: dict[str, set[str]] = {}
    for example in build_examples_v2():
        by_split.setdefault(example.split, set()).add(example.family)
    assert by_split["train"].isdisjoint(by_split["val"] | by_split["test"])
    assert by_split["val"].isdisjoint(by_split["test"])
    splits = assign_splits_v2()
    every = (*FAMILIES, *FAMILIES_V2)
    for level in SENSITIVITY_LEVELS:
        counts = Counter(splits[f.id] for f in every if f.sensitivity == level)
        assert counts["test"] >= 6 and counts["val"] >= 6 and counts["train"] >= 20, (level, counts)


def test_v2_generation_is_deterministic_with_unique_ids() -> None:
    first, second = build_examples_v2(), build_examples_v2()
    assert first == second
    assert len({e.id for e in first}) == len(first)
    assert all("{" not in e.text and "}" not in e.text for e in first)


def test_v2_frozen_test_split_is_intact(worker_dir: Path) -> None:
    data = worker_dir / "data/v2"
    frozen = check_frozen(data)
    targets = json.loads((worker_dir / "targets_v2.json").read_text(encoding="utf-8"))
    assert sha256_file(data / "test_frozen.jsonl") == targets["frozen_test_sha256"]
    assert len(frozen) == 2160
    assert {e.split for e in frozen} == {"test"}
    assert {e.lang for e in frozen} == set(LANGUAGES)
    assert [e.id for e in frozen] == [e.id for e in build_examples_v2() if e.split == "test"]
    b_frames = {lang: [f.split("{obj}") for f in FRAMES_B[lang].values()] for lang in LANGUAGES}
    for e in frozen:
        assert any(e.text.startswith(pre) and e.text.endswith(post) for pre, post in b_frames[e.lang]), e


def test_v2_frozen_split_has_enough_restricted_per_gated_language(worker_dir: Path) -> None:
    frozen = check_frozen(worker_dir / "data/v2")
    counts = Counter(e.lang for e in frozen if e.sensitivity == "restricted")
    assert all(counts[lang] >= 100 for lang in GATED_LANGUAGES), counts
    assert len({e.family for e in frozen if e.sensitivity == "restricted"}) == 12


def test_v2_thresholds_equal_v1(worker_dir: Path) -> None:
    v1 = json.loads((worker_dir / "targets.json").read_text(encoding="utf-8"))
    v2 = json.loads((worker_dir / "targets_v2.json").read_text(encoding="utf-8"))
    for key in (
        "gated_languages",
        "restricted_recall_min",
        "restricted_precision_min",
        "macro_f1_must_exceed_rules",
        "latency_p95_ms_max",
        "threshold_procedure",
        "regularisation_procedure",
    ):
        assert v1[key] == v2[key], key


def test_review_sheet_matches_the_source(worker_dir: Path) -> None:
    """The reviewer fills the last three columns; the text columns must still match the source."""
    with (worker_dir / "data/v2/review_sheet.csv").open(encoding="utf-8", newline="") as handle:
        committed = [row[:-3] for row in csv.reader(handle)]
    expected = [row[:-3] for row in csv.reader(io.StringIO(review_sheet()))]
    assert committed == expected
