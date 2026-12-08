# A1 plan: multilingual prompt-sensitivity classifier (data, baselines, CI gate)

Planning provenance: step A1 of the two-part plan the founder approved (A: NLP classifier, B: LangGraph ops
worker). A0, where the server decides routing sensitivity, shipped in PR #580. A2 (a FastAPI or ONNX
shadow-mode service) comes after this and is out of scope here. B2 (`workers/ops-agent/`) is built in
another session and is not touched here.

## Problem

`src/services/ai/prompt-classifier.ts` decides a prompt's sensitivity with English substring rules
(`patient`, `salary`, `credential`, ...). A Hindi, Arabic or Assamese prompt about a patient's HIV result
contains none of those strings, is labelled `public`, and can be routed to an outside model.

## Acceptance criteria (checkable)

1. `workers/nlp-classifier/` is a Python 3.12 project outside the pnpm workspace, with `pytest`, `ruff`
   and `mypy --strict` clean.
2. Labels: the 4 sensitivity levels and 12 `AiTaskCategory` values, each with a written definition
   (`LABELS.md`); a test fails if they drift from `src/services/ai/types.ts`.
3. Data: synthetic only, written for this repo, no customer data. Languages `en`, `hi`, `hi_latn`, `ar`
   gated; `as`, `bn` report-only. Split by template family, so no family appears in two splits. The
   test split is frozen (`data/test_frozen.jsonl` plus its SHA-256) and committed before any training
   code exists. Hindi, Arabic, Assamese and Bengali text is marked awaiting native-speaker review.
4. Baseline 1: the TS rules ported to Python, with a parity test against the TS output on the same
   inputs (fixture committed, regenerated from the TS source in CI).
5. Baseline 2: logistic regression on frozen `intfloat/multilingual-e5-small` embeddings, computed with
   the int8 ONNX encoder that would ship. Fine-tune only if this misses the targets.
6. Targets fixed in `targets.json` before any measurement; never moved afterwards.
7. CI: `.github/workflows/nlp-classifier.yml` runs checks, trains, scores on the frozen test set,
   exports ONNX int8, and fails below target. Training happens in Actions (this machine: 7.7 GB RAM,
   no GPU).
8. Model card, dataset card, calibration report and error analysis.
9. A draft PR with a per-language table against both baselines on the frozen test set and raw command
   output. No merge, deploy or spend.

## Steps (in commit order)

1. This plan, `LABELS.md`, `targets.json`.
2. Data generator and the frozen test split (+ split and freeze tests).
3. Red tests for the rules port, parity, metrics and gate; run and record the failures.
4. Rules port and TS parity fixture; tests green.
5. Encoder fetch and int8 quantisation, training, evaluation, gate, ONNX head export, workflow.
6. Cards, results from the CI run, Decision Ledger row.

## Out of scope

Serving (A2), wiring the classifier into routing, any production change, fine-tuning unless (5) misses.
