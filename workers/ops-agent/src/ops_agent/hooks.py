"""Named points in the workflow. The worker never acts on them; tests swap `reached` to kill the process there."""

from collections.abc import Callable


def _ignore(name: str) -> None:
    return None


reached: Callable[[str], None] = _ignore
