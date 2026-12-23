from __future__ import annotations

import base64
import json
import os
import subprocess
import sys
import tempfile
import uuid
from collections.abc import Iterator
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import psycopg
import pytest

from tests.fake_mcp import FakeMcpServer, FakeMcpState

WORKER_DIR = Path(__file__).resolve().parents[1]
TODAY = "2026-12-07"
# Titles double as canaries: none of them may appear in traces or in plaintext checkpoints.
OVERDUE_IN_PROGRESS = {"id": "task-0001", "title": "CANARY-alpha vendor contract", "status": "in-progress", "dueDate": "2026-11-20", "priority": "high"}
OVERDUE_PENDING = {"id": "task-0002", "title": "CANARY-bravo patient intake form", "status": "pending", "dueDate": "2026-12-01", "priority": "medium"}
NOT_DUE = {"id": "task-0003", "title": "CANARY-charlie quarterly review", "status": "pending", "dueDate": "2026-12-20", "priority": "low"}
OVERDUE_DONE = {"id": "task-0004", "title": "CANARY-delta closed item", "status": "completed", "dueDate": "2026-11-01", "priority": "low"}
CANARIES = ("CANARY-alpha", "CANARY-bravo", "CANARY-charlie", "CANARY-delta", "CANARY-evidence")


@pytest.fixture(scope="session")
def postgres_admin_url() -> Iterator[str]:
    url = os.environ.get("OPS_AGENT_TEST_DATABASE_URL")
    if url:
        yield url
        return
    if os.environ.get("CI"):
        pytest.fail("OPS_AGENT_TEST_DATABASE_URL must be set in CI; these tests must not be skipped there.")
    try:
        import pgserver
    except ImportError:
        pytest.skip("No OPS_AGENT_TEST_DATABASE_URL and pgserver is not installed.")
    server = pgserver.get_server(tempfile.mkdtemp(prefix="ops-agent-pg-"), cleanup_mode="stop")  # type: ignore[attr-defined,unused-ignore]  # pgserver is only installed locally
    yield server.get_uri()


@pytest.fixture
def database_url(postgres_admin_url: str) -> Iterator[str]:
    """A fresh, empty database per test."""
    name = f"ops_agent_{uuid.uuid4().hex[:12]}"
    with psycopg.connect(postgres_admin_url, autocommit=True) as conn:
        conn.execute(f'create database "{name}"')
    base, _, _ = postgres_admin_url.rpartition("/")
    yield f"{base}/{name}"
    with psycopg.connect(postgres_admin_url, autocommit=True) as conn:
        conn.execute(f'drop database if exists "{name}" with (force)')


@pytest.fixture
def mcp() -> Iterator[FakeMcpServer]:
    state = FakeMcpState()
    for task in (OVERDUE_IN_PROGRESS, OVERDUE_PENDING, NOT_DUE, OVERDUE_DONE):
        state.tasks[task["id"]] = dict(task)
    state.projects = [{"id": "proj-1", "name": "CANARY-charlie project", "status": "active", "dueDate": "2026-12-31"}]
    state.knowledge_answer = "CANARY-evidence: vendor has not signed."
    with FakeMcpServer(state) as server:
        yield server


@pytest.fixture
def checkpoint_key() -> str:
    return base64.b64encode(os.urandom(32)).decode()


@pytest.fixture
def worker_env(mcp: FakeMcpServer, database_url: str, checkpoint_key: str) -> dict[str, str]:
    return {
        "OPS_AGENT_MCP_URL": mcp.url,
        "OPS_AGENT_API_KEY": mcp.state.api_key,
        "OPS_AGENT_DATABASE_URL": database_url,
        "OPS_AGENT_CHECKPOINT_KEY": checkpoint_key,
        "OPS_AGENT_MODEL": "fake",
        "OPS_AGENT_TODAY": TODAY,
        "OPS_AGENT_WAIT_POLL_SECONDS": "0.05",
        "OPS_AGENT_WAIT_BUDGET_SECONDS": "0.2",
    }


@dataclass
class WorkerRun:
    returncode: int
    stdout: str
    stderr: str

    @property
    def result(self) -> dict[str, Any]:
        lines = [line for line in self.stdout.splitlines() if line.strip()]
        assert lines, f"worker printed nothing; stderr:\n{self.stderr}"
        parsed: dict[str, Any] = json.loads(lines[-1])
        return parsed


def run_worker(env: dict[str, str], thread: str, crash_at: str | None = None) -> WorkerRun:
    """Runs the worker as a separate process, so a crash is a real process exit with no cleanup."""
    args = [sys.executable, "-m", "tests.crash_runner", crash_at] if crash_at else [sys.executable, "-m", "ops_agent"]
    full_env = {**os.environ, **env, "PYTHONPATH": os.pathsep.join([str(WORKER_DIR / "src"), str(WORKER_DIR)])}
    full_env.pop("LANGGRAPH_AES_KEY", None)
    proc = subprocess.run([*args, "run", "--thread", thread], cwd=WORKER_DIR, env=full_env, capture_output=True, text=True, timeout=120)
    return WorkerRun(proc.returncode, proc.stdout, proc.stderr)
