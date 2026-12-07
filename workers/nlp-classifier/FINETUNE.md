# Fine-tune procedure (fixed before it runs)

Written 2026-12-07, after baseline 2 (logistic regression on the frozen encoder) missed 5 targets in CI run
47774410535, and before any fine-tuning code ran. The founder chose this path ("Fine-tune in Actions").

## Integrity statement

The baseline run's test-set error analysis has been read, so the test split is no longer unseen by the
engineer. To keep the second measurement honest:

- **No data change.** Families, frames, splits and the frozen test file (SHA-256 `4d31c9da…`) are
  untouched. No family was added, removed or relabelled in response to the errors.
- **No target change.** `targets.json` v1 applies unchanged, including the validation-only threshold
  procedure.
- **Generic recipe.** The hyperparameters below are common defaults for fine-tuning a small sentence
  encoder. They were not chosen to fix any test family the error analysis named. Only the epoch is
  selected, on validation.
- **One scored run.** The test split is scored once for this recipe. If it misses, that is reported and
  work stops. Repeated tuning against the test split is not allowed.

## Recipe

| Item | Value |
|---|---|
| Start | `intfloat/multilingual-e5-small`, the same pinned revision `614241f6…` |
| Trainable | All transformer layers. The word-embedding matrix is frozen (96M of 118M parameters, so it fits CPU memory and time) |
| Input | `"query: " + prompt`, max 128 tokens, mean pooling (same as the shipped encoder) |
| Training head | Linear 384 → 4, used only during fine-tuning |
| Loss | Cross-entropy, class weights `n / (4 · n_class)` from train |
| Optimiser | AdamW, lr 3e-5 for the encoder and 1e-3 for the head, weight decay 0.01, linear warm-up over the first 10% of steps then linear decay |
| Batch, epochs | 32, up to 4 |
| Seed | 0 (Python, numpy, torch) |
| Epoch selection | Highest mean gated-language sensitivity macro F1 on **validation** (argmax of the training head) |
| Export | Selected encoder → ONNX → int8 (`quantize_dynamic`, QInt8), exactly as the baseline encoder |
| Shipped head | Rebuilt by the unchanged `train.py` on the fine-tuned int8 embeddings: C, temperature and restricted threshold all chosen on validation, as `targets.json` prescribes |
| Scored | The unchanged `evaluate.py` and gate, on the frozen test split, against both baselines |

Baseline 2's results stay in the PR as a reported baseline. From now on the CI gate applies to the
fine-tuned model.
