import re
from pathlib import Path

from nlp_classifier.labels import (
    CATEGORY_DEFINITIONS,
    GATED_LANGUAGES,
    LANGUAGES,
    REPORT_ONLY_LANGUAGES,
    SENSITIVITY_DEFINITIONS,
    SENSITIVITY_LEVELS,
    TASK_CATEGORIES,
)


def _union(source: str, name: str) -> list[str]:
    match = re.search(rf"export type {name} =([^;]+);", source)
    assert match, f"{name} not found in types.ts"
    return re.findall(r'"([a-z_]+)"', match.group(1))


def test_labels_match_the_router_types(repo_dir: Path) -> None:
    source = (repo_dir / "src/services/ai/types.ts").read_text(encoding="utf-8")
    assert list(SENSITIVITY_LEVELS) == _union(source, "AiSensitivity")
    assert list(TASK_CATEGORIES) == _union(source, "AiTaskCategory")


def test_every_label_has_a_definition() -> None:
    assert set(SENSITIVITY_DEFINITIONS) == set(SENSITIVITY_LEVELS)
    assert set(CATEGORY_DEFINITIONS) == set(TASK_CATEGORIES)
    assert all(len(text) > 20 for text in [*SENSITIVITY_DEFINITIONS.values(), *CATEGORY_DEFINITIONS.values()])


def test_language_groups() -> None:
    assert set(GATED_LANGUAGES) | set(REPORT_ONLY_LANGUAGES) == set(LANGUAGES)
    assert not set(GATED_LANGUAGES) & set(REPORT_ONLY_LANGUAGES)
