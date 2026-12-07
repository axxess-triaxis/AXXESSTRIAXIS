"""A small MCP (Streamable HTTP, JSON-RPC 2.0) client for POST /api/agents/mcp.

The worker can reach five tools and no others, whatever a model or a document says. Writes go
only through update_task_status, which the server holds for a person's approval, and every write
carries a caller idempotency key so a retry returns the first approval request instead of a new one.
"""

from __future__ import annotations

import itertools
import json
import time
from dataclasses import dataclass
from typing import Any

import httpx

PROTOCOL_VERSION = "2025-06-18"
ALLOWED_TOOLS = frozenset({"list_tasks", "list_projects", "query_knowledge_hub", "update_task_status", "get_pending_tool_call"})
WRITE_TOOLS = frozenset({"update_task_status"})
IDEMPOTENCY_KEY_FIELD = "com.triaxisventures/idempotencyKey"
IDEMPOTENCY_STATUS_FIELD = "com.triaxisventures/idempotency"


class ToolNotAllowedError(RuntimeError):
    pass


class McpAuthError(RuntimeError):
    """The key is missing, wrong or revoked. Never retried."""


class McpError(RuntimeError):
    def __init__(self, code: int, message: str) -> None:
        super().__init__(f"MCP error {code}: {message}")
        self.code = code


@dataclass(frozen=True)
class ToolResult:
    text: str
    is_error: bool
    idempotency_not_applied: bool

    def json(self) -> Any:
        return json.loads(self.text)


class McpClient:
    def __init__(self, url: str, api_key: str, *, transport: httpx.BaseTransport | None = None, timeout: float = 30.0, retries: int = 2) -> None:
        self._http = httpx.Client(
            transport=transport, timeout=timeout, headers={"authorization": f"Bearer {api_key}", "accept": "application/json, text/event-stream"}
        )
        self._url = url
        self._retries = retries
        self._ids = itertools.count(1)

    def close(self) -> None:
        self._http.close()

    def _post(self, body: dict[str, Any]) -> httpx.Response:
        for attempt in range(self._retries + 1):
            try:
                response = self._http.post(self._url, json=body)
            except httpx.TransportError:
                if attempt == self._retries:
                    raise
            else:
                if response.status_code in (401, 403):
                    raise McpAuthError(f"MCP server refused the agent key ({response.status_code}).")
                if response.status_code < 500 or attempt == self._retries:
                    response.raise_for_status()
                    return response
            time.sleep(0.5 * 2**attempt)
        raise AssertionError("unreachable")

    def _request(self, method: str, params: dict[str, Any]) -> dict[str, Any]:
        payload = self._post({"jsonrpc": "2.0", "id": next(self._ids), "method": method, "params": params}).json()
        if "error" in payload:
            error = payload["error"]
            raise McpError(int(error.get("code", -32603)), str(error.get("message", "")))
        result: dict[str, Any] = payload["result"]
        return result

    def initialize(self) -> None:
        self._request("initialize", {"protocolVersion": PROTOCOL_VERSION, "capabilities": {}, "clientInfo": {"name": "axxess-ops-agent", "version": "0.1.0"}})
        self._post({"jsonrpc": "2.0", "method": "notifications/initialized"})

    def call_tool(self, name: str, arguments: dict[str, Any], *, idempotency_key: str | None = None) -> ToolResult:
        if name not in ALLOWED_TOOLS:
            raise ToolNotAllowedError(f"{name} is not a tool this worker may call.")
        if name in WRITE_TOOLS and not idempotency_key:
            raise ValueError(f"{name} needs an idempotency key, so a retry cannot ask for a second approval.")
        params: dict[str, Any] = {"name": name, "arguments": arguments}
        if idempotency_key:
            params["_meta"] = {IDEMPOTENCY_KEY_FIELD: idempotency_key}
        result = self._request("tools/call", params)
        content = result.get("content") or []
        text = "".join(str(part.get("text", "")) for part in content if isinstance(part, dict) and part.get("type") == "text")
        meta = result.get("_meta") or {}
        return ToolResult(
            text=text,
            is_error=bool(result.get("isError")),
            idempotency_not_applied=isinstance(meta, dict) and meta.get(IDEMPOTENCY_STATUS_FIELD) == "not_applied",
        )
