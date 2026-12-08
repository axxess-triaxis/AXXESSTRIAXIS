"""One JSON line per event on stderr. Only names, counts, durations and costs: never tenant text."""

from __future__ import annotations

import json
import sys

TraceValue = str | int | float | bool | None


def emit(event: str, **fields: TraceValue) -> None:
    print(json.dumps({"event": event, **fields}), file=sys.stderr, flush=True)
