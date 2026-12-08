"""What a model may propose, checked in code rather than trusted from the model."""

from __future__ import annotations

import hashlib
from collections import Counter
from collections.abc import Mapping
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, ValidationError

TaskStatus = Literal["pending", "in-progress", "completed", "blocked"]


class Proposal(BaseModel):
    model_config = ConfigDict(frozen=True, extra="ignore")

    task_id: str = Field(min_length=1, max_length=128)
    new_status: TaskStatus
    reason: str = Field(default="", max_length=500)
    evidence: list[str] = Field(default_factory=list, max_length=5)


def validate_proposals(raw: object, overdue: Mapping[str, Mapping[str, Any]], *, max_proposals: int) -> tuple[list[Proposal], dict[str, int]]:
    """Keeps proposals that change one overdue task this run just read, at most max_proposals.

    Anything else -- a task id from a document, a task that is not overdue, no real change, a
    second change to the same task, any other action -- is dropped and only counted.
    """
    dropped: Counter[str] = Counter()
    items = raw.get("proposals") if isinstance(raw, dict) else None
    if not isinstance(items, list):
        dropped["invalid"] += 1
        return [], dict(dropped)

    kept: list[Proposal] = []
    seen: set[str] = set()
    for item in items:
        try:
            proposal = Proposal.model_validate(item)
        except ValidationError:
            dropped["invalid"] += 1
            continue
        task = overdue.get(proposal.task_id)
        if task is None:
            dropped["unknown_task"] += 1
        elif task.get("status") == proposal.new_status:
            dropped["no_change"] += 1
        elif proposal.task_id in seen:
            dropped["duplicate_task"] += 1
        elif len(kept) >= max_proposals:
            dropped["over_limit"] += 1
        else:
            seen.add(proposal.task_id)
            kept.append(proposal)
    return kept, dict(dropped)


def idempotency_key(thread: str, proposal: Proposal) -> str:
    """Same run, task and target status give the same key, so a resumed run finds its first request."""
    digest = hashlib.sha256(f"{thread}\x1f{proposal.task_id}\x1f{proposal.new_status}".encode()).hexdigest()
    return f"ops-{digest[:40]}"
