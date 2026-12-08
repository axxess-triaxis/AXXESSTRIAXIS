"""The worker's own table (one row per run, used for pruning) and the per-thread lock."""

from __future__ import annotations

import hashlib
from collections.abc import Iterator
from contextlib import contextmanager
from typing import Any

import psycopg

RUNS_DDL = """
create table if not exists ops_agent_runs (
  thread_id text primary key,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  outcome text
)
"""


def thread_lock_key(thread: str) -> int:
    """A signed 64-bit advisory lock key for one thread id."""
    return int.from_bytes(hashlib.sha256(f"ops-agent:{thread}".encode()).digest()[:8], "big", signed=True)


def ensure_schema(conn: psycopg.Connection[Any]) -> None:
    conn.execute(RUNS_DDL)


@contextmanager
def thread_lock(conn: psycopg.Connection[Any], thread: str) -> Iterator[bool]:
    """Yields False when another worker holds this thread, so two processes never drive one run."""
    row = conn.execute("select pg_try_advisory_lock(%s)", (thread_lock_key(thread),)).fetchone()
    acquired = bool(row and row[0])
    try:
        yield acquired
    finally:
        if acquired:
            conn.execute("select pg_advisory_unlock(%s)", (thread_lock_key(thread),))


def record_run(conn: psycopg.Connection[Any], thread: str, outcome: str) -> None:
    conn.execute(
        "insert into ops_agent_runs (thread_id, outcome) values (%s, %s) on conflict (thread_id) do update set outcome = excluded.outcome, updated_at = now()",
        (thread, outcome),
    )


def threads_older_than(conn: psycopg.Connection[Any], days: int) -> list[str]:
    rows = conn.execute("select thread_id from ops_agent_runs where updated_at < now() - make_interval(days => %s)", (days,)).fetchall()
    return [str(row[0]) for row in rows]


def forget_run(conn: psycopg.Connection[Any], thread: str) -> None:
    conn.execute("delete from ops_agent_runs where thread_id = %s", (thread,))
