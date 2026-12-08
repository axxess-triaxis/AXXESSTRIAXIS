"""The overdue-work review as a LangGraph state graph.

collect -> evidence -> propose -> submit -> wait (-> resume_wait -> wait ...) -> report

Each node's result is checkpointed (durability="sync") before the next node starts, so a process
that dies anywhere resumes at the node it was in. Re-running submit is safe because every request
carries the same idempotency key; re-running wait only reads. While a person has not decided, the
run pauses before resume_wait and the process exits; a later invocation resumes the wait.
"""

from __future__ import annotations

import time
from collections.abc import Callable
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta
from typing import Any, TypedDict, cast

from langgraph.graph import END, START, StateGraph

from ops_agent import hooks, tracing
from ops_agent.mcp_client import McpClient, McpError
from ops_agent.model import INSTRUCTIONS, ProposalModel
from ops_agent.proposals import Proposal, idempotency_key, validate_proposals
from ops_agent.settings import Settings

TERMINAL_STATES = frozenset({"executed", "rejected", "failed", "unknown", "timed_out", "ran_without_approval", "not_submitted", "failed_to_submit"})
SERVER_STATES = frozenset({"pending_approval", "executed", "rejected", "failed", "unknown"})
EVIDENCE_CHARS = 800


class Usage(TypedDict):
    model_calls: int
    input_tokens: int
    output_tokens: int
    cost_usd: float


class Submission(TypedDict):
    task_id: str
    new_status: str
    idempotency_key: str
    pending_tool_call_id: str | None
    state: str


class ReviewState(TypedDict, total=False):
    thread: str
    today: str
    overdue: dict[str, dict[str, Any]]
    projects: list[dict[str, Any]]
    evidence: list[dict[str, Any]]
    proposals: list[dict[str, Any]]
    dropped: dict[str, int]
    submissions: list[Submission]
    usage: Usage
    halted: str | None
    wait_started_at: str | None
    outcome: str | None
    report: dict[str, Any] | None


class WallTimeExceededError(RuntimeError):
    pass


@dataclass
class Deps:
    settings: Settings
    client: McpClient
    model: ProposalModel
    started: float
    now: Callable[[], datetime] = lambda: datetime.now(UTC)


def initial_state(thread: str, today: str) -> ReviewState:
    return {
        "thread": thread,
        "today": today,
        "overdue": {},
        "projects": [],
        "evidence": [],
        "proposals": [],
        "dropped": {},
        "submissions": [],
        "usage": {"model_calls": 0, "input_tokens": 0, "output_tokens": 0, "cost_usd": 0.0},
        "halted": None,
        "wait_started_at": None,
        "outcome": None,
        "report": None,
    }


def _traced(name: str, deps: Deps, node: Callable[[ReviewState], dict[str, Any]]) -> Callable[[ReviewState], dict[str, Any]]:
    def run(state: ReviewState) -> dict[str, Any]:
        if time.monotonic() - deps.started > deps.settings.max_wall_seconds:
            raise WallTimeExceededError(name)
        began = time.monotonic()
        update = node(state)
        usage = update.get("usage", state.get("usage")) or {}
        tracing.emit(
            "step",
            node=name,
            ms=round((time.monotonic() - began) * 1000, 1),
            model_calls=usage.get("model_calls"),
            tokens=(usage.get("input_tokens", 0) + usage.get("output_tokens", 0)) if usage else None,
            cost_usd=usage.get("cost_usd"),
        )
        return update

    return run


def build_graph(deps: Deps) -> StateGraph[ReviewState]:
    settings = deps.settings
    client = deps.client

    def collect(state: ReviewState) -> dict[str, Any]:
        tasks = client.call_tool("list_tasks", {"limit": 100}).json()
        overdue = {
            str(task["id"]): {key: task.get(key) for key in ("id", "title", "status", "dueDate", "priority", "projectId")}
            for task in tasks
            if isinstance(task, dict) and task.get("dueDate") and str(task["dueDate"])[:10] < state["today"] and task.get("status") != "completed"
        }
        projects = [
            {key: project.get(key) for key in ("id", "name", "status", "dueDate")}
            for project in client.call_tool("list_projects", {"limit": 50}).json()
            if isinstance(project, dict)
        ]
        return {"overdue": overdue, "projects": projects}

    def evidence(state: ReviewState) -> dict[str, Any]:
        found: list[dict[str, Any]] = []
        for task in list(state["overdue"].values())[: settings.max_evidence_queries]:
            result = client.call_tool(
                "query_knowledge_hub", {"question": f"What is the latest status, blocker or decision about the task titled {task['title']!r}?"}
            )
            if result.is_error:
                continue
            try:
                payload = result.json()
                text = payload.get("answer", "") if isinstance(payload, dict) else str(payload)
            except ValueError:
                text = result.text
            found.append({"task_id": task["id"], "text": str(text)[:EVIDENCE_CHARS], "text_is_untrusted_data": True})
        return {"evidence": found}

    def propose(state: ReviewState) -> dict[str, Any]:
        usage = Usage(**state["usage"])
        if usage["model_calls"] >= settings.max_model_calls:
            return {"halted": "max_model_calls"}
        briefing = {
            "instructions": INSTRUCTIONS,
            "today": state["today"],
            "overdue_tasks": list(state["overdue"].values()),
            "projects": state["projects"],
            "evidence": state["evidence"],
        }
        reply = deps.model.propose(briefing)
        usage["model_calls"] += 1
        usage["input_tokens"] += reply.input_tokens
        usage["output_tokens"] += reply.output_tokens
        usage["cost_usd"] = round(usage["cost_usd"] + reply.cost_usd, 6)
        halted = None
        if usage["input_tokens"] + usage["output_tokens"] > settings.max_tokens:
            halted = "max_tokens"
        elif usage["cost_usd"] > settings.max_cost_usd:
            halted = "max_cost_usd"
        kept, dropped = validate_proposals(reply.raw, state["overdue"], max_proposals=settings.max_proposals)
        return {"usage": usage, "halted": halted, "proposals": [] if halted else [item.model_dump() for item in kept], "dropped": dropped}

    def submit(state: ReviewState) -> dict[str, Any]:
        hooks.reached("before_submit")
        halted = state.get("halted")
        submissions: list[Submission] = []
        for raw in state["proposals"]:
            proposal = Proposal.model_validate(raw)
            key = idempotency_key(state["thread"], proposal)
            entry: Submission = {
                "task_id": proposal.task_id,
                "new_status": proposal.new_status,
                "idempotency_key": key,
                "pending_tool_call_id": None,
                "state": "not_submitted",
            }
            submissions.append(entry)
            if halted:
                continue
            try:
                result = client.call_tool("update_task_status", {"taskId": proposal.task_id, "status": proposal.new_status}, idempotency_key=key)
            except McpError:
                entry["state"] = "failed_to_submit"
                continue
            finally:
                hooks.reached("after_submit")
            if result.idempotency_not_applied:
                # The connection has Always Allow: the server ran this change with no approval and no
                # retry protection. Stop writing; a person has to remove the grant.
                entry["state"] = "ran_without_approval"
                halted = "standing_grant"
            elif result.is_error:
                entry["state"] = "failed_to_submit"
            else:
                payload = result.json()
                status = payload.get("status") if isinstance(payload, dict) else None
                entry["pending_tool_call_id"] = payload.get("pendingToolCallId") if isinstance(payload, dict) else None
                entry["state"] = status if status in SERVER_STATES and entry["pending_tool_call_id"] else "failed_to_submit"
        return {"submissions": submissions, "halted": halted, "wait_started_at": state.get("wait_started_at") or deps.now().isoformat()}

    def wait(state: ReviewState) -> dict[str, Any]:
        submissions = [Submission(**item) for item in state["submissions"]]
        started_at = datetime.fromisoformat(state["wait_started_at"] or deps.now().isoformat())
        deadline = started_at + timedelta(hours=settings.wait_deadline_hours)
        budget_ends = time.monotonic() + settings.wait_budget_seconds
        first_round = True
        while True:
            for entry in submissions:
                if entry["state"] != "pending_approval" or not entry["pending_tool_call_id"]:
                    continue
                result = client.call_tool("get_pending_tool_call", {"pending_tool_call_id": entry["pending_tool_call_id"]})
                payload = None if result.is_error else result.json()
                status = payload.get("status") if isinstance(payload, dict) else None
                if status in SERVER_STATES:
                    # "unknown": approved, but no result was recorded. It may or may not have run,
                    # so it is reported for a person to check and never submitted again.
                    entry["state"] = status
            if first_round:
                hooks.reached("during_wait")
                first_round = False
            if not any(entry["state"] == "pending_approval" for entry in submissions):
                return {"submissions": submissions}
            if deps.now() >= deadline:
                for entry in submissions:
                    if entry["state"] == "pending_approval":
                        entry["state"] = "timed_out"  # the request stays in the app for a person
                return {"submissions": submissions}
            if time.monotonic() >= budget_ends:
                break
            time.sleep(settings.wait_poll_seconds)
        return {"submissions": submissions}

    def resume_wait(state: ReviewState) -> dict[str, Any]:
        # Compiled with interrupt_before=["resume_wait"]: the run pauses here every time and the
        # process exits; the next invocation resumes into wait. A static pause has no stored resume
        # value, so a crash during a wait can never make a later wait return early.
        return {}

    def report(state: ReviewState) -> dict[str, Any]:
        if any(item["state"] == "executed" for item in state["submissions"]):
            hooks.reached("after_approval")
        halted = state.get("halted")
        outcome = "cap_exceeded" if halted and halted.startswith("max_") else "completed"
        summary = {
            "overdue_count": len(state["overdue"]),
            "submissions": [{"task_id": item["task_id"], "new_status": item["new_status"], "state": item["state"]} for item in state["submissions"]],
            "dropped": state["dropped"],
            "halted": halted,
            "usage": state["usage"],
        }
        tracing.emit("report", outcome=outcome, submissions=len(state["submissions"]), halted=halted)
        return {"outcome": outcome, "report": summary}

    def after_collect(state: ReviewState) -> str:
        return "evidence" if state["overdue"] else "report"

    def after_propose(state: ReviewState) -> str:
        return "submit" if state["proposals"] and not state.get("halted") else "report"

    def after_wait(state: ReviewState) -> str:
        return "resume_wait" if any(item["state"] == "pending_approval" for item in state["submissions"]) else "report"

    graph: StateGraph[ReviewState] = StateGraph(ReviewState)
    for name, node in (
        ("collect", collect),
        ("evidence", evidence),
        ("propose", propose),
        ("submit", submit),
        ("wait", wait),
        ("resume_wait", resume_wait),
        ("report", report),
    ):
        graph.add_node(name, cast(Any, _traced(name, deps, node)))
    graph.add_edge(START, "collect")
    graph.add_conditional_edges("collect", after_collect, ["evidence", "report"])
    graph.add_edge("evidence", "propose")
    graph.add_conditional_edges("propose", after_propose, ["submit", "report"])
    graph.add_edge("submit", "wait")
    graph.add_conditional_edges("wait", after_wait, ["resume_wait", "report"])
    graph.add_edge("resume_wait", "wait")
    graph.add_edge("report", END)
    return graph
