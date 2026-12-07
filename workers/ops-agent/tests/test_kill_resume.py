"""Kill the worker process at each point of the workflow, resume it, and count real effects.

The claim under test: whatever point the process dies at, each proposal gets exactly one approval
request, and each task changes at most once (exactly once when a person approves).
"""

from __future__ import annotations

import os
import subprocess
import sys
from typing import Any

import psycopg
import pytest

from tests.conftest import CANARIES, OVERDUE_IN_PROGRESS, OVERDUE_PENDING, WORKER_DIR, run_worker
from tests.crash_runner import CRASH_EXIT_CODE
from tests.fake_mcp import FakeMcpServer

EXPECTED_PROPOSALS = 2  # task-0001 and task-0002 are overdue and not completed


def drive_to_end(env: dict[str, str], thread: str, mcp: FakeMcpServer, *, approve: bool = True) -> dict[str, Any]:
    """Re-invokes the worker like a scheduler would, approving whatever is waiting in between."""
    for _ in range(8):
        run = run_worker(env, thread)
        assert run.returncode == 0, run.stderr
        result = run.result
        if result["outcome"] != "waiting":
            return result
        if approve:
            for pending_id in mcp.state.pending_ids():
                mcp.state.approve(pending_id)
    raise AssertionError("worker never finished")


def submission_states(result: dict[str, Any]) -> dict[str, str]:
    return {item["task_id"]: item["state"] for item in result["report"]["submissions"]}


def test_happy_path_one_approval_and_one_effect_per_proposal(worker_env: dict[str, str], mcp: FakeMcpServer) -> None:
    result = drive_to_end(worker_env, "happy", mcp)

    assert result["outcome"] == "completed"
    assert mcp.state.approvals_created == EXPECTED_PROPOSALS
    assert mcp.state.effects == {OVERDUE_IN_PROGRESS["id"]: 1, OVERDUE_PENDING["id"]: 1}
    assert submission_states(result) == {OVERDUE_IN_PROGRESS["id"]: "executed", OVERDUE_PENDING["id"]: "executed"}
    assert "create_task" not in mcp.state.calls


@pytest.mark.parametrize(
    ("crash_at", "before_crash"),
    [
        ("before_submit", "nothing"),
        ("after_submit", "nothing"),
        ("during_wait", "run_to_wait"),
        ("after_approval", "run_to_wait_and_approve"),
    ],
)
def test_kill_and_resume(worker_env: dict[str, str], mcp: FakeMcpServer, crash_at: str, before_crash: str) -> None:
    thread = f"kill-{crash_at}"
    if before_crash != "nothing":
        first = run_worker(worker_env, thread)
        assert first.returncode == 0, first.stderr
        assert first.result["outcome"] == "waiting"
        if before_crash == "run_to_wait_and_approve":
            for pending_id in mcp.state.pending_ids():
                mcp.state.approve(pending_id)

    crashed = run_worker(worker_env, thread, crash_at=crash_at)
    assert crashed.returncode == CRASH_EXIT_CODE, f"never reached {crash_at}:\n{crashed.stdout}\n{crashed.stderr}"
    if crash_at == "after_submit":
        assert mcp.state.approvals_created == 1, "the crash should land after the first approval request"

    result = drive_to_end(worker_env, thread, mcp)

    assert result["outcome"] == "completed"
    assert mcp.state.approvals_created == EXPECTED_PROPOSALS
    assert mcp.state.effects == {OVERDUE_IN_PROGRESS["id"]: 1, OVERDUE_PENDING["id"]: 1}
    assert set(submission_states(result).values()) == {"executed"}


def test_finished_run_submits_nothing_again(worker_env: dict[str, str], mcp: FakeMcpServer) -> None:
    drive_to_end(worker_env, "finished", mcp)
    calls_before = mcp.state.calls.count("update_task_status")

    again = run_worker(worker_env, "finished")

    assert again.returncode == 0, again.stderr
    assert again.result["outcome"] == "completed"
    assert mcp.state.calls.count("update_task_status") == calls_before


def test_rejection_is_reported_and_never_resubmitted(worker_env: dict[str, str], mcp: FakeMcpServer) -> None:
    first = run_worker(worker_env, "reject")
    assert first.result["outcome"] == "waiting"
    rows = {row.args["taskId"]: row.id for row in mcp.state.rows.values()}
    mcp.state.reject(rows[OVERDUE_IN_PROGRESS["id"]])
    mcp.state.approve(rows[OVERDUE_PENDING["id"]])

    result = drive_to_end(worker_env, "reject", mcp, approve=False)

    assert submission_states(result) == {OVERDUE_IN_PROGRESS["id"]: "rejected", OVERDUE_PENDING["id"]: "executed"}
    assert mcp.state.approvals_created == EXPECTED_PROPOSALS
    assert mcp.state.effects == {OVERDUE_PENDING["id"]: 1}


def test_executed_without_result_is_unknown_and_never_retried(worker_env: dict[str, str], mcp: FakeMcpServer) -> None:
    first = run_worker(worker_env, "unknown")
    assert first.result["outcome"] == "waiting"
    for pending_id in mcp.state.pending_ids():
        mcp.state.approve(pending_id, record_result=False)

    result = drive_to_end(worker_env, "unknown", mcp, approve=False)
    run_worker(worker_env, "unknown")

    assert set(submission_states(result).values()) == {"unknown"}
    assert mcp.state.approvals_created == EXPECTED_PROPOSALS
    assert mcp.state.calls.count("update_task_status") == EXPECTED_PROPOSALS


def test_no_decision_by_the_deadline_ends_the_run_and_leaves_the_request(worker_env: dict[str, str], mcp: FakeMcpServer) -> None:
    env = {**worker_env, "OPS_AGENT_WAIT_DEADLINE_HOURS": "0"}

    result = drive_to_end(env, "deadline", mcp, approve=False)

    assert result["outcome"] == "completed"
    assert set(submission_states(result).values()) == {"timed_out"}
    assert len(mcp.state.pending_ids()) == EXPECTED_PROPOSALS
    assert mcp.state.effects == {}


def test_revoked_key_stops_the_run_without_retrying(worker_env: dict[str, str], mcp: FakeMcpServer) -> None:
    first = run_worker(worker_env, "revoked")
    assert first.result["outcome"] == "waiting"
    mcp.state.revoked = True

    run = run_worker(worker_env, "revoked")

    assert run.returncode == 3
    assert run.result["outcome"] == "auth_failed"
    assert mcp.state.approvals_created == EXPECTED_PROPOSALS


def test_standing_grant_stops_further_writes(worker_env: dict[str, str], mcp: FakeMcpServer) -> None:
    """With Always Allow the server runs the first change at once, unprotected; the worker must stop there."""
    mcp.state.grant_update_task_status = True

    result = drive_to_end(worker_env, "grant", mcp)

    assert result["report"]["halted"] == "standing_grant"
    assert sum(mcp.state.effects.values()) == 1
    assert sorted(submission_states(result).values()) == ["not_submitted", "ran_without_approval"]


def test_a_second_worker_on_the_same_thread_does_nothing(worker_env: dict[str, str], mcp: FakeMcpServer, database_url: str) -> None:
    from ops_agent.store import thread_lock_key

    with psycopg.connect(database_url, autocommit=True) as holder:
        holder.execute("select pg_advisory_lock(%s)", (thread_lock_key("busy"),))
        run = run_worker(worker_env, "busy")

    assert run.returncode == 0, run.stderr
    assert run.result["outcome"] == "already_running"
    assert mcp.state.calls == []


def test_traces_and_checkpoints_hold_no_tenant_text(worker_env: dict[str, str], mcp: FakeMcpServer, database_url: str) -> None:
    first = run_worker(worker_env, "privacy")
    assert first.result["outcome"] == "waiting"
    assert '"event": "step"' in first.stderr

    for canary in CANARIES:
        assert canary not in first.stderr
        assert canary not in first.stdout
    with psycopg.connect(database_url) as conn:
        blobs = [
            bytes(row[0])
            for row in conn.execute(
                "select convert_to(checkpoint::text, 'UTF8') from checkpoints"
                " union all select blob from checkpoint_blobs where blob is not null"
                " union all select blob from checkpoint_writes"
            )
        ]
    assert blobs, "expected stored checkpoints"
    for canary in CANARIES:
        assert not any(canary.encode() in blob for blob in blobs), f"{canary} stored in plaintext"


def test_prune_deletes_old_threads(worker_env: dict[str, str], mcp: FakeMcpServer, database_url: str) -> None:
    drive_to_end(worker_env, "old", mcp)
    drive_to_end(worker_env, "recent", mcp)
    with psycopg.connect(database_url, autocommit=True) as conn:
        conn.execute("update ops_agent_runs set updated_at = now() - interval '30 days' where thread_id = 'old'")

    env = {**os.environ, **worker_env, "PYTHONPATH": os.pathsep.join([str(WORKER_DIR / "src"), str(WORKER_DIR)]), "OPS_AGENT_CHECKPOINT_TTL_DAYS": "14"}
    proc = subprocess.run([sys.executable, "-m", "ops_agent", "prune"], cwd=WORKER_DIR, env=env, capture_output=True, text=True, timeout=60)

    assert proc.returncode == 0, proc.stderr
    with psycopg.connect(database_url) as conn:
        counts: dict[str, int] = dict(conn.execute("select thread_id, count(*) from checkpoints group by thread_id").fetchall())
        runs = [row[0] for row in conn.execute("select thread_id from ops_agent_runs")]
    assert "old" not in counts
    assert counts.get("recent", 0) > 0
    assert runs == ["recent"]
