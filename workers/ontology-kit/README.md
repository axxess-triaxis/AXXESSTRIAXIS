# AXXESS Ontology Kit

This worker connects AXXESS TRIaxis to:

- **LinkML** for the application ontology and generated JSON Schema.
- **The exact AXXESS ODK fork** at `https://github.com/axxess-triaxis/ontology-development-kit`
  for Docker-based ontology lifecycle and quality-control workflows.

The integration is not a Python-package-only dependency: `odk/axxess-triaxis-odk.yaml` is consumed by
the ODK workflow, and `.github/workflows/ontology-kit.yml` runs the fork link check and ODK container.

## Commands

```bash
cd workers/ontology-kit
uv sync --frozen --extra dev
uv run ontology-kit validate
uv run ontology-kit export
make -C odk ODK_CORE=../../../.odk-fork/core validate
uv run ruff check .
uv run mypy src tests
uv run pytest -v
```

Generated JSON Schema is written to `build/axxess-triaxis.schema.json`.

The `ontology:odk:validate` workspace script uses ODK Core from the checked-out
`axxess-triaxis/ontology-development-kit` fork to seed a temporary project from
`odk/axxess-triaxis-odk.yaml`. The `Ontology Kit` GitHub Actions workflow checks
out that fork with its pinned ODK Core submodule before running the seeding check.
