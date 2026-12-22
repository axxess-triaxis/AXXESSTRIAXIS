import argparse
from pathlib import Path

import pytest

from nlp_classifier.gate import main as gate_main
from nlp_classifier.model.paths import WORKER, add_dir_args, worker_path


def test_paths_inside_the_worker_are_accepted() -> None:
    assert worker_path(WORKER / "data" / "v2") == WORKER / "data" / "v2"


@pytest.mark.parametrize("value", ["/etc/passwd", str(WORKER / ".." / "secrets.json")])
def test_paths_outside_the_worker_are_refused(value: str) -> None:
    with pytest.raises(ValueError, match="outside"):
        worker_path(value)


def test_symlink_out_of_the_worker_is_refused(tmp_path: Path) -> None:
    link = WORKER / "artifacts" / "test-escape-link"
    link.parent.mkdir(parents=True, exist_ok=True)
    link.symlink_to(tmp_path)
    try:
        with pytest.raises(ValueError, match="outside"):
            worker_path(link)
    finally:
        link.unlink()


def test_cli_dir_arguments_reject_paths_outside_the_worker() -> None:
    parser = argparse.ArgumentParser()
    add_dir_args(parser, reports=True)
    with pytest.raises(SystemExit):
        parser.parse_args(["--head-dir", "/tmp/elsewhere"])
    args = parser.parse_args(["--head-dir", str(WORKER / "artifacts" / "v2" / "A" / "head")])
    assert args.head_dir == WORKER / "artifacts" / "v2" / "A" / "head"


def test_gate_refuses_result_files_outside_the_worker(tmp_path: Path) -> None:
    outside = tmp_path / "results.json"
    outside.write_text("{}", encoding="utf-8")
    with pytest.raises(ValueError, match="outside"):
        gate_main([str(outside), str(WORKER / "targets.json")])
