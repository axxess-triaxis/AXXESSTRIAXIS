"""Parity between the Python rules port and the TypeScript rules on the same inputs.

`parity/ts_rules_expected.jsonl` is produced by `parity/dump_ts_rules.ts` from the real TS module. CI
regenerates it from the current TS source and points PARITY_TS_OUTPUT at the fresh file, so a change
to the TS rules without a matching port fails here.
"""

import json
import os
from pathlib import Path

import pytest

from nlp_classifier.rules import classify


def _load(path: Path) -> list[dict[str, str]]:
    with path.open(encoding="utf-8") as handle:
        return [json.loads(line) for line in handle if line.strip()]


def _inputs(worker_dir: Path) -> dict[str, str]:
    rows = _load(worker_dir / "parity/inputs.jsonl")
    return {row["id"]: row["text"] for row in rows}


def _check(expected_path: Path, inputs: dict[str, str]) -> None:
    expected = _load(expected_path)
    assert {row["id"] for row in expected} == set(inputs), "TS output and inputs cover different ids"
    mismatches = []
    for row in expected:
        got = classify(inputs[row["id"]])
        want = {k: row[k] for k in ("sensitivity", "category", "language")}
        if got != want:
            mismatches.append((row["id"], inputs[row["id"]], want, got))
    assert not mismatches, f"{len(mismatches)} mismatches, first: {mismatches[:3]}"


def test_parity_inputs_cover_the_frozen_test_splits(worker_dir: Path) -> None:
    inputs = _inputs(worker_dir)
    frozen = _load(worker_dir / "data/test_frozen.jsonl") + _load(worker_dir / "data/v2/test_frozen.jsonl")
    assert {row["id"] for row in frozen} <= set(inputs)
    assert len(inputs) > len(frozen), "edge cases missing"


def test_python_port_matches_committed_ts_output(worker_dir: Path) -> None:
    _check(worker_dir / "parity/ts_rules_expected.jsonl", _inputs(worker_dir))


def test_python_port_matches_live_ts_output(worker_dir: Path) -> None:
    live = os.environ.get("PARITY_TS_OUTPUT")
    if not live:
        pytest.skip("PARITY_TS_OUTPUT not set (CI sets it after running the TS rules)")
    _check(Path(live), _inputs(worker_dir))
