# workers/nlp-classifier

Step A1 of the multilingual prompt-sensitivity classifier: data, two baselines and a CI gate. Python 3.12,
managed with `uv`, outside the pnpm workspace. Nothing here is deployed. Start with `PLAN.md`.

| File | What |
|---|---|
| `PLAN.md` | Scope, acceptance criteria, commit order |
| `LABELS.md` | Label definitions (sensitivity and task category) |
| `targets.json` | Targets, fixed before measuring |
| `DATASET_CARD.md`, `MODEL_CARD.md` | Cards |
| `data/test_frozen.jsonl` | Frozen test split (hash in `data/test_frozen.sha256`) |
| `parity/` | TS rules dump script, inputs and committed TS output |
| `reports/` | Results from the CI run named in the PR |

## Commands

```bash
uv sync --extra model
uv run ruff check . && uv run ruff format --check . && uv run mypy src tests && uv run pytest
uv run python -m nlp_classifier.data.generate --out data      # train/val; checks the frozen split
uv run python -m nlp_classifier.model.fetch                    # pinned e5 ONNX -> int8 (CI)
uv run python -m nlp_classifier.model.train                    # head, temperature, threshold (CI)
uv run python -m nlp_classifier.model.evaluate                 # frozen test split, reports/ (CI)
uv run python -m nlp_classifier.gate reports/results.json targets.json
```

Training and scoring run in `.github/workflows/nlp-classifier.yml`; the encoder download is about 470 MB.
Regenerate the TS parity fixture after changing the TS rules:

```bash
uv run python parity/make_inputs.py
npx --yes tsx@4.20.6 workers/nlp-classifier/parity/dump_ts_rules.ts \
  workers/nlp-classifier/parity/inputs.jsonl workers/nlp-classifier/parity/ts_rules_expected.jsonl
```
