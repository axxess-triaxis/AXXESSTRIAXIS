"""Runs the worker CLI, but kills the process at one named point in the workflow.

Usage: python -m tests.crash_runner <point> run --thread <id>

os._exit skips every finally block, atexit handler and flush, like a SIGKILL or a Lambda
timeout. The worker's own code has no crash switch; this file swaps its no-op hook.
"""

from __future__ import annotations

import os
import sys

from ops_agent import __main__ as cli
from ops_agent import hooks

CRASH_EXIT_CODE = 137


def main() -> None:
    point = sys.argv[1]

    def crash_here(name: str) -> None:
        if name == point:
            sys.stdout.flush()
            os._exit(CRASH_EXIT_CODE)

    hooks.reached = crash_here
    sys.argv = [sys.argv[0], *sys.argv[2:]]
    cli.main()


if __name__ == "__main__":
    main()
