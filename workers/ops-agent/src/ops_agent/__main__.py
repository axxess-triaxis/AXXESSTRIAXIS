"""python -m ops_agent run [--thread ID] | python -m ops_agent prune

run prints one JSON line: {"thread", "outcome", "report"}. Exit codes: 0 ran (including
"waiting"), 2 bad configuration, 3 the agent key was refused.
"""

from __future__ import annotations

import argparse
import json
import sys
from datetime import UTC, datetime

from ops_agent.settings import Settings
from ops_agent.worker import prune, run_once


def main() -> None:
    parser = argparse.ArgumentParser(prog="ops_agent")
    commands = parser.add_subparsers(dest="command", required=True)
    run_parser = commands.add_parser("run", help="start or resume an overdue-work review")
    run_parser.add_argument("--thread", help="run id; default overdue-review-<UTC date>")
    commands.add_parser("prune", help="delete runs and checkpoints older than OPS_AGENT_CHECKPOINT_TTL_DAYS")
    args = parser.parse_args()

    try:
        settings = Settings.from_env()
    except ValueError as error:
        print(f"configuration error: {error}", file=sys.stderr)
        sys.exit(2)

    if args.command == "prune":
        print(json.dumps({"pruned": prune(settings)}))
        return

    today = (settings.today or datetime.now(UTC).date()).isoformat()
    result = run_once(settings, thread=args.thread or f"overdue-review-{today}")
    print(json.dumps(result), flush=True)
    if result["outcome"] == "auth_failed":
        sys.exit(3)


if __name__ == "__main__":
    main()
