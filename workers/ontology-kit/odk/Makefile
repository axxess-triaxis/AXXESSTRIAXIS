ODK_CORE ?= ../../../.odk-fork/core
ODK_CONFIG := axxess-triaxis-odk.yaml
ODK_OUTPUT := ../build/odk-seed

.PHONY: validate schema
validate:
	uv --project "$(ODK_CORE)" run odk seed -C "$(ODK_CONFIG)" -D "$(ODK_OUTPUT)" -g

schema:
	uv run --project .. ontology-kit export
