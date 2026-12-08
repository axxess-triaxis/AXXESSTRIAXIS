from __future__ import annotations

import base64
import binascii
import os
from collections.abc import Mapping
from dataclasses import dataclass
from datetime import date
from typing import Literal

ModelKind = Literal["fake", "bedrock"]


def _float(env: Mapping[str, str], name: str, default: float) -> float:
    raw = env.get(name)
    if raw is None or raw == "":
        return default
    value = float(raw)
    if value < 0:
        raise ValueError(f"{name} must not be negative.")
    return value


def _int(env: Mapping[str, str], name: str, default: int) -> int:
    return int(_float(env, name, default))


def _required(env: Mapping[str, str], name: str) -> str:
    value = env.get(name, "").strip()
    if not value:
        raise ValueError(f"{name} is required.")
    return value


@dataclass(frozen=True)
class Settings:
    mcp_url: str
    api_key: str
    database_url: str
    checkpoint_key: bytes
    model: ModelKind
    bedrock_model_id: str = "openai.gpt-oss-20b-1:0"
    bedrock_region: str = "ap-southeast-2"
    price_input_per_mtok: float = 0.0
    price_output_per_mtok: float = 0.0
    today: date | None = None
    # Caps. A run that reaches one stops and reports; it never submits past a cap.
    max_steps: int = 40
    max_model_calls: int = 1
    max_tokens: int = 20_000
    max_cost_usd: float = 0.05
    max_wall_seconds: float = 600.0
    max_proposals: int = 3
    max_evidence_queries: int = 5
    # Waiting for a person: one invocation polls for wait_budget_seconds, then pauses the run;
    # after wait_deadline_hours with no decision, the request is left in the app and the run ends.
    wait_poll_seconds: float = 30.0
    wait_budget_seconds: float = 120.0
    wait_deadline_hours: float = 72.0
    checkpoint_ttl_days: int = 14

    @classmethod
    def from_env(cls, env: Mapping[str, str] | None = None) -> Settings:
        env = os.environ if env is None else env
        try:
            key = base64.b64decode(_required(env, "OPS_AGENT_CHECKPOINT_KEY"), validate=True)
        except binascii.Error as error:
            raise ValueError("OPS_AGENT_CHECKPOINT_KEY must be base64.") from error
        if len(key) != 32:
            raise ValueError("OPS_AGENT_CHECKPOINT_KEY must decode to 32 bytes (AES-256).")

        model = _required(env, "OPS_AGENT_MODEL")
        if model not in ("fake", "bedrock"):
            raise ValueError("OPS_AGENT_MODEL must be fake or bedrock.")
        price_in = _float(env, "OPS_AGENT_PRICE_INPUT_PER_MTOK", 0.0)
        price_out = _float(env, "OPS_AGENT_PRICE_OUTPUT_PER_MTOK", 0.0)
        if model == "bedrock" and (price_in <= 0 or price_out <= 0):
            # Without real prices the cost cap would always read zero.
            raise ValueError("OPS_AGENT_PRICE_INPUT_PER_MTOK and OPS_AGENT_PRICE_OUTPUT_PER_MTOK are required for the bedrock model.")

        today_raw = env.get("OPS_AGENT_TODAY", "").strip()
        return cls(
            mcp_url=_required(env, "OPS_AGENT_MCP_URL"),
            api_key=_required(env, "OPS_AGENT_API_KEY"),
            database_url=_required(env, "OPS_AGENT_DATABASE_URL"),
            checkpoint_key=key,
            model="bedrock" if model == "bedrock" else "fake",
            bedrock_model_id=env.get("OPS_AGENT_BEDROCK_MODEL_ID", cls.bedrock_model_id),
            bedrock_region=env.get("OPS_AGENT_BEDROCK_REGION", cls.bedrock_region),
            price_input_per_mtok=price_in,
            price_output_per_mtok=price_out,
            today=date.fromisoformat(today_raw) if today_raw else None,
            max_steps=_int(env, "OPS_AGENT_MAX_STEPS", cls.max_steps),
            max_model_calls=_int(env, "OPS_AGENT_MAX_MODEL_CALLS", cls.max_model_calls),
            max_tokens=_int(env, "OPS_AGENT_MAX_TOKENS", cls.max_tokens),
            max_cost_usd=_float(env, "OPS_AGENT_MAX_COST_USD", cls.max_cost_usd),
            max_wall_seconds=_float(env, "OPS_AGENT_MAX_WALL_SECONDS", cls.max_wall_seconds),
            max_proposals=min(_int(env, "OPS_AGENT_MAX_PROPOSALS", cls.max_proposals), 3),
            max_evidence_queries=_int(env, "OPS_AGENT_MAX_EVIDENCE_QUERIES", cls.max_evidence_queries),
            wait_poll_seconds=_float(env, "OPS_AGENT_WAIT_POLL_SECONDS", cls.wait_poll_seconds),
            wait_budget_seconds=_float(env, "OPS_AGENT_WAIT_BUDGET_SECONDS", cls.wait_budget_seconds),
            wait_deadline_hours=_float(env, "OPS_AGENT_WAIT_DEADLINE_HOURS", cls.wait_deadline_hours),
            checkpoint_ttl_days=_int(env, "OPS_AGENT_CHECKPOINT_TTL_DAYS", cls.checkpoint_ttl_days),
        )
