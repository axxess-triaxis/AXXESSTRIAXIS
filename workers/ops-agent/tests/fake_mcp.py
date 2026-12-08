"""An in-process stand-in for POST /api/agents/mcp, with the rules the worker depends on.

It copies the real route's behaviour (src/app/api/agents/mcp/route.ts and
src/services/agents/agentToolCallIdempotency.ts) closely enough to count what matters:
how many approval requests were created and how many times a task was actually changed.

- Bearer key checked on every request; a revoked key gets 401.
- Notifications get 202 with no body.
- A critical call without a grant creates one approval and one pending row; a caller key in
  params._meta["com.triaxisventures/idempotencyKey"] returns the existing row on a retry and
  refuses the same key with other arguments.
- With an "Always Allow" grant the call runs at once and the result carries
  _meta {"com.triaxisventures/idempotency": "not_applied"}.
- get_pending_tool_call reports "unknown" for an executed row with no result.
"""

from __future__ import annotations

import json
import threading
import uuid
from dataclasses import dataclass, field
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from typing import Any

KEY_FIELD = "com.triaxisventures/idempotencyKey"
NOT_APPLIED = {"com.triaxisventures/idempotency": "not_applied"}


@dataclass
class PendingRow:
    id: str
    approval_id: str
    tool: str
    args: dict[str, Any]
    status: str = "pending"  # pending | executed | rejected | failed
    result: Any = None


@dataclass
class FakeMcpState:
    api_key: str = "test-agent-key-0123456789"
    revoked: bool = False
    grant_update_task_status: bool = False
    tasks: dict[str, dict[str, Any]] = field(default_factory=dict)
    projects: list[dict[str, Any]] = field(default_factory=list)
    knowledge_answer: str = "No recorded blocker."
    rows: dict[str, PendingRow] = field(default_factory=dict)
    rows_by_key: dict[str, str] = field(default_factory=dict)
    approvals_created: int = 0
    effects: dict[str, int] = field(default_factory=dict)
    calls: list[str] = field(default_factory=list)
    lock: threading.Lock = field(default_factory=threading.Lock)

    # What a person does in the app.
    def approve(self, pending_id: str, *, record_result: bool = True) -> None:
        with self.lock:
            row = self.rows[pending_id]
            assert row.status == "pending", f"row {pending_id} already {row.status}"
            row.status = "executed"
            self._apply(row.args)
            row.result = {"id": row.args["taskId"], "status": row.args["status"]} if record_result else {}

    def reject(self, pending_id: str) -> None:
        with self.lock:
            row = self.rows[pending_id]
            assert row.status == "pending"
            row.status = "rejected"

    def pending_ids(self) -> list[str]:
        with self.lock:
            return [row.id for row in self.rows.values() if row.status == "pending"]

    def _apply(self, args: dict[str, Any]) -> None:
        task_id = args["taskId"]
        self.tasks[task_id]["status"] = args["status"]
        self.effects[task_id] = self.effects.get(task_id, 0) + 1


def _text(payload: Any) -> dict[str, Any]:
    return {"content": [{"type": "text", "text": payload if isinstance(payload, str) else json.dumps(payload)}]}


def _canonical(value: Any) -> str:
    return json.dumps(value, sort_keys=True)


class _Handler(BaseHTTPRequestHandler):
    state: FakeMcpState

    def log_message(self, format: str, *args: Any) -> None:  # noqa: A002 - quiet test output
        return

    def _send(self, status: int, body: dict[str, Any] | None) -> None:
        raw = b"" if body is None else json.dumps(body).encode()
        self.send_response(status)
        if body is not None:
            self.send_header("content-type", "application/json")
        self.send_header("content-length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def do_POST(self) -> None:
        state = self.state
        if self.headers.get("authorization") != f"Bearer {state.api_key}" or state.revoked:
            self._send(401, {"error": "Invalid or revoked agent API key."})
            return
        body = json.loads(self.rfile.read(int(self.headers.get("content-length", "0"))) or b"{}")
        rpc_id = body.get("id")
        method = body.get("method", "")
        if rpc_id is None and method.startswith("notifications/"):
            self._send(202, None)
            return
        if method == "initialize":
            self._send(200, {"jsonrpc": "2.0", "id": rpc_id, "result": {"protocolVersion": "2025-06-18", "capabilities": {"tools": {}}}})
            return
        if method != "tools/call":
            self._send(200, {"jsonrpc": "2.0", "id": rpc_id, "error": {"code": -32601, "message": f"Unknown method: {method}"}})
            return
        params = body.get("params") or {}
        name = params.get("name", "")
        args = params.get("arguments") or {}
        with state.lock:
            state.calls.append(name)
        result = self._call(name, args, (params.get("_meta") or {}).get(KEY_FIELD))
        if "error" in result:
            self._send(200, {"jsonrpc": "2.0", "id": rpc_id, "error": result["error"]})
        else:
            self._send(200, {"jsonrpc": "2.0", "id": rpc_id, "result": result})

    def _call(self, name: str, args: dict[str, Any], key: str | None) -> dict[str, Any]:
        state = self.state
        with state.lock:
            if name == "list_tasks":
                return _text(list(state.tasks.values()))
            if name == "list_projects":
                return _text(state.projects)
            if name == "query_knowledge_hub":
                return _text({"answer": state.knowledge_answer, "confidence": 0.4, "citations": []})
            if name == "get_pending_tool_call":
                row = state.rows.get(str(args.get("pending_tool_call_id")))
                if row is None:
                    return {**_text("No pending tool call with this id belongs to this connection."), "isError": True}
                has_result = row.result is not None and row.result != {}
                status = "pending_approval" if row.status == "pending" else ("unknown" if row.status == "executed" and not has_result else row.status)
                return _text(
                    {
                        "pendingToolCallId": row.id,
                        "approvalRequestId": row.approval_id,
                        "toolName": row.tool,
                        "status": status,
                        "result": row.result if has_result else None,
                    }
                )
            if name == "update_task_status":
                if args.get("taskId") not in state.tasks:
                    return {**_text("Task was not found for this organization."), "isError": True}
                scoped = f"conn-1:{key}" if key else None
                if scoped and scoped in state.rows_by_key:
                    row = state.rows[state.rows_by_key[scoped]]
                    if row.tool != name or _canonical(row.args) != _canonical(args):
                        return {
                            "error": {
                                "code": -32009,
                                "message": "This idempotency key was already used by this connection for a different tool or different arguments.",
                            }
                        }
                    status = "pending_approval" if row.status == "pending" else row.status
                    return _text({"status": status, "approvalRequestId": row.approval_id, "pendingToolCallId": row.id, "duplicate": True})
                if state.grant_update_task_status:
                    state._apply(args)
                    payload = _text(state.tasks[args["taskId"]])
                    return {**payload, "_meta": NOT_APPLIED} if key else payload
                state.approvals_created += 1
                row = PendingRow(id=str(uuid.uuid4()), approval_id=str(uuid.uuid4()), tool=name, args=dict(args))
                state.rows[row.id] = row
                if scoped:
                    state.rows_by_key[scoped] = row.id
                return _text({"status": "pending_approval", "approvalRequestId": row.approval_id, "pendingToolCallId": row.id})
            return {"error": {"code": -32601, "message": f"Unknown tool: {name}"}}


class FakeMcpServer:
    def __init__(self, state: FakeMcpState | None = None) -> None:
        self.state = state or FakeMcpState()
        handler = type("BoundHandler", (_Handler,), {"state": self.state})
        self._server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
        self._thread = threading.Thread(target=self._server.serve_forever, daemon=True)

    @property
    def url(self) -> str:
        host, port = self._server.server_address[:2]
        return f"http://{host!s}:{port}/api/agents/mcp"

    def __enter__(self) -> FakeMcpServer:
        self._thread.start()
        return self

    def __exit__(self, *exc: object) -> None:
        self._server.shutdown()
        self._server.server_close()
