# v2 training and scoring procedure (fixed before it runs)

Written 2026-12-07, after the v2 test split was frozen in commit 0da7703 (SHA-256 `b8317191…`) and
before any v2 training or scoring ran. The founder asked for this step ("Build v2 dataset") after both v1
models missed their targets (baseline 2 in run 47774410535, the fine-tune in run 47775605203).

## Integrity statement

- **Why v2.** Both v1 misses came down to the same thing: 24 restricted topics are too few for a model
  to generalise to restricted topics it has not seen. The v1 test split was read during error analysis,
  so it can no longer measure anything honestly. It now counts as training data.
- **What changed.** Only the data:
  - 96 new families (36 restricted), written before any v2 measurement;
  - frame set B, new request wording used only in the test split;
  - a larger validation split.
  The v2 test families were picked by hash (`split-v2`), not by hand. No family was written to match a
  v1 error, and none was edited after the split was drawn.
- **Targets unchanged.** `targets_v2.json` copies every v1 threshold and procedure (restricted recall
  ≥0.95 and precision ≥0.80 per gated language, macro F1 above the rules, CPU p95 <150 ms). It adds only
  the dataset name and the frozen hash.
- **One scored run.** The v2 test split is scored once, for the procedure below. If the selected
  candidate misses any target, that gets reported and work stops. There is no retuning against v2 test.
- **Native review.** The Hindi, romanised Hindi and Arabic text has not been reviewed by a native
  speaker yet (`data/v2/review_sheet.csv`). The founder decides whether to score before or after that
  review. Review edits to test-split text would change the frozen file, so they would need a v3 freeze
  with a new hash and a new ledger row.

## Data (v2)

| Split | Families | Restricted families | Frames | Examples |
|---|---|---|---|---|
| train | 108 (v1 train and v1 test, plus 52 new) | 36 | A | 10,752 |
| validation | 30 (10 v1 val, plus 20 new) | 12 | A | 2,640 |
| test (frozen) | 30 new, never used in v1 | 12 | B (held out) | 2,160, with 144 restricted per gated language |

## Candidates

Both are trained on v2 train. Every choice below is made on v2 validation.

| | Candidate A | Candidate B |
|---|---|---|
| Encoder | Frozen e5-small, int8: baseline 2 unchanged | Fine-tuned by the FINETUNE.md recipe unchanged (seed 0, batch 32, up to 4 epochs, lr 3e-5 for the encoder and 1e-3 for the heads, weight decay 0.01, 10% warm-up, word embeddings frozen, epoch chosen on validation), plus one change: a training-only category head |
| Training loss | n/a | class-weighted CE on sensitivity + 0.5 × CE on task category. The category head keeps the encoder from discarding category signal, which the v1 fine-tune lost (its category macro F1 dropped) |
| Shipped head | `train.py`: C, temperature and restricted threshold chosen on validation, as `targets_v2.json` prescribes | the same `train.py` on the fine-tuned int8 embeddings |

## Selection and gate

1. Train both candidates.
2. `python -m nlp_classifier.model.select A=<head A> B=<head B>` reads only `head.json` and picks the
   candidate with the higher validation gated-language sensitivity macro F1, measured after its
   validation threshold. A tie goes to A, the simpler model.
3. Score both candidates and the rules on the frozen v2 test split with the unchanged `evaluate.py`
   (`--data-dir data/v2 --targets targets_v2.json`). Report both.
4. The CI gate (`nlp_classifier.gate … targets_v2.json`) applies to the selected candidate only.

## Not yet run

The `--multitask` path in `finetune.py` has not been run yet: torch is not installed locally, and training
runs in Actions. The CI workflow is not wired to v2 until the founder decides on timing: score now, or
after native review.
