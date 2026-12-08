from __future__ import annotations

import argparse
import json
from pathlib import Path

import yaml
from linkml.generators.jsonschemagen import JsonSchemaGenerator

ROOT = Path(__file__).resolve().parents[2]
SCHEMA = ROOT / "schema" / "axxess-triaxis.yaml"
ODK_CONFIG = ROOT / "odk" / "axxess-triaxis-odk.yaml"
ODK_SOURCE_URL = "https://github.com/axxess-triaxis/ontology-development-kit"
BUILD = ROOT / "build"


def validate() -> dict[str, object]:
    if not SCHEMA.is_file():
        raise ValueError(f"Missing LinkML schema: {SCHEMA}")
    if not ODK_CONFIG.is_file():
        raise ValueError(f"Missing ODK configuration: {ODK_CONFIG}")

    schema = yaml.safe_load(SCHEMA.read_text(encoding="utf-8"))
    odk = yaml.safe_load(ODK_CONFIG.read_text(encoding="utf-8"))
    classes = schema.get("classes", {})
    required_classes = {"Organization", "AxxessEntity", "Task", "Document", "Meeting"}
    missing = sorted(required_classes - set(classes))
    if missing:
        raise ValueError(f"Missing required LinkML classes: {', '.join(missing)}")
    if odk.get("github_org") != "axxess-triaxis" or odk.get("repo") != "AXXESSTRIAXIS":
        raise ValueError("ODK configuration is not linked to axxess-triaxis/AXXESSTRIAXIS")

    JsonSchemaGenerator(str(SCHEMA), top_class="Task").serialize()
    return {
        "linkml_schema": str(SCHEMA),
        "odk_config": str(ODK_CONFIG),
        "odk_source": ODK_SOURCE_URL,
        "validated_classes": sorted(required_classes),
    }


def export_schema() -> dict[str, object]:
    result = validate()
    BUILD.mkdir(parents=True, exist_ok=True)
    output = BUILD / "axxess-triaxis.schema.json"
    output.write_text(
        json.dumps(
            json.loads(JsonSchemaGenerator(str(SCHEMA), top_class="Task").serialize()),
            indent=2,
            sort_keys=True,
        )
        + "\n",
        encoding="utf-8",
    )
    return {**result, "generated": str(output)}


def main() -> int:
    parser = argparse.ArgumentParser(prog="ontology-kit")
    subparsers = parser.add_subparsers(dest="command", required=True)
    subparsers.add_parser("validate")
    subparsers.add_parser("export")
    args = parser.parse_args()

    if args.command == "validate":
        print(json.dumps(validate(), sort_keys=True))
    else:
        print(json.dumps(export_schema(), sort_keys=True))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
