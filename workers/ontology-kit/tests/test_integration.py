from pathlib import Path

import yaml

from ontology_kit.cli import ODK_CONFIG, ODK_SOURCE_URL, SCHEMA, validate


def test_exact_odk_fork_is_linked() -> None:
    assert ODK_SOURCE_URL == "https://github.com/axxess-triaxis/ontology-development-kit"
    assert ODK_CONFIG.is_file()
    config = yaml.safe_load(ODK_CONFIG.read_text(encoding="utf-8"))
    assert config["github_org"] == "axxess-triaxis"
    assert config["repo"] == "AXXESSTRIAXIS"
    assert config["git_main_branch"] == "main"


def test_linkml_schema_contains_governed_entities() -> None:
    result = validate()
    validated_classes = result["validated_classes"]
    assert isinstance(validated_classes, list)
    assert set(validated_classes) == {
        "Organization",
        "AxxessEntity",
        "Task",
        "Document",
        "Meeting",
    }
    assert SCHEMA.is_file()


def test_generated_schema_is_writable(tmp_path: Path) -> None:
    # Exercise the generator separately from repository build output.
    from linkml.generators.jsonschemagen import JsonSchemaGenerator

    generated = JsonSchemaGenerator(str(SCHEMA), top_class="Task").serialize()
    destination = tmp_path / "schema.json"
    destination.write_text(generated, encoding="utf-8")
    assert destination.is_file()
    assert '"Task"' in destination.read_text(encoding="utf-8")
