"""One invocation: start a run, or resume it from its last checkpoint. Safe to call on a schedule."""

from __future__ import annotations

import time
from datetime import UTC, datetime
from typing import Any

import httpx
import psycopg
from langgraph.checkpoint.postgres import PostgresSaver
from langgraph.checkpoint.serde.encrypted import EncryptedSerializer
from psycopg.rows import dict_row

from ops_agent import store, tracing
from ops_agent.graph import Deps, WallTimeExceededError, build_graph, initial_state
from ops_agent.mcp_client import McpAuthError, McpClient
from ops_agent.model import FakeModel, ProposalModel, build_bedrock_model
from ops_agent.settings import Settings


def build_model(settings: Settings) -> ProposalModel:
    if settings.model == "bedrock":
        return build_bedrock_model(
            settings.bedrock_model_id,
            settings.bedrock_region,
            price_input_per_mtok=settings.price_input_per_mtok,
            price_output_per_mtok=settings.price_output_per_mtok,
        )
    return FakeModel()


def open_saver(conn: psycopg.Connection[dict[str, Any]], settings: Settings) -> PostgresSaver:
    saver = PostgresSaver(conn, serde=EncryptedSerializer.from_pycryptodome_aes(key=settings.checkpoint_key))
    saver.setup()
    return saver


def run_once(settings: Settings, *, thread: str, model: ProposalModel | None = None, transport: httpx.BaseTransport | None = None) -> dict[str, Any]:
    today = (settings.today or datetime.now(UTC).date()).isoformat()
    with psycopg.connect(settings.database_url, autocommit=True) as lock_conn:
        store.ensure_schema(lock_conn)
        with store.thread_lock(lock_conn, thread) as acquired:
            if not acquired:
                tracing.emit("skipped", reason="already_running")
                return {"thread": thread, "outcome": "already_running", "report": None}
            client = McpClient(settings.mcp_url, settings.api_key, transport=transport)
            try:
                with psycopg.connect(settings.database_url, autocommit=True, prepare_threshold=0, row_factory=dict_row) as conn:
                    result = _drive(settings, thread, today, client, model or build_model(settings), open_saver(conn, settings))
            finally:
                client.close()
            store.record_run(lock_conn, thread, str(result["outcome"]))
            return result


def _drive(settings: Settings, thread: str, today: str, client: McpClient, model: ProposalModel, saver: PostgresSaver) -> dict[str, Any]:
    graph = build_graph(Deps(settings=settings, client=client, model=model, started=time.monotonic())).compile(
        checkpointer=saver, interrupt_before=["resume_wait"]
    )
    config: Any = {"configurable": {"thread_id": thread}, "recursion_limit": settings.max_steps}
    snapshot = graph.get_state(config)
    try:
        if not snapshot.values:
            client.initialize()
            graph.invoke(initial_state(thread, today), config, durability="sync")
        elif snapshot.next:
            client.initialize()
            graph.invoke(None, config, durability="sync")
    except McpAuthError:
        tracing.emit("stopped", reason="auth_failed")
        return {"thread": thread, "outcome": "auth_failed", "report": None}
    except WallTimeExceededError as error:
        tracing.emit("stopped", reason="max_wall_seconds", node=str(error))
        return {"thread": thread, "outcome": "wall_time_exceeded", "report": None}

    snapshot = graph.get_state(config)
    if snapshot.next:
        return {"thread": thread, "outcome": "waiting", "report": None}
    return {"thread": thread, "outcome": snapshot.values.get("outcome"), "report": snapshot.values.get("report")}


def prune(settings: Settings) -> int:
    """Deletes runs (and their checkpoints) untouched for checkpoint_ttl_days."""
    with (
        psycopg.connect(settings.database_url, autocommit=True) as runs_conn,
        psycopg.connect(settings.database_url, autocommit=True, prepare_threshold=0, row_factory=dict_row) as conn,
    ):
        store.ensure_schema(runs_conn)
        saver = open_saver(conn, settings)
        old = store.threads_older_than(runs_conn, settings.checkpoint_ttl_days)
        for thread in old:
            saver.delete_thread(thread)
            store.forget_run(runs_conn, thread)
    tracing.emit("pruned", threads=len(old))
    return len(old)
