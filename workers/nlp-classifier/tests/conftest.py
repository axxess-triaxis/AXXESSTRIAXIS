from pathlib import Path

import pytest

WORKER = Path(__file__).resolve().parents[1]
REPO = WORKER.parents[1]


@pytest.fixture
def worker_dir() -> Path:
    return WORKER


@pytest.fixture
def repo_dir() -> Path:
    return REPO
