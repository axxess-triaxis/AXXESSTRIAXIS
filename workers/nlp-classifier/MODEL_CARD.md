# Model card: AXXESS prompt-sensitivity classifier, A1 baseline

Status: **A1 evaluation artefact, not deployed and not wired into routing.** Serving in shadow mode is
step A2.

## What it does

Given one prompt, returns probabilities over `public`, `internal`, `confidential`, `restricted` and a task
category from `AiTaskCategory`. Intended use: decide whether a prompt may leave the tenant's approved
models, in languages the English rules miss.

## Architecture

1. `intfloat/multilingual-e5-small` (MIT licence), pinned Hub revision
   `614241f622f53c4eeff9890bdc4f31cfecc418b3`, file `onnx/model.onnx`, quantised in CI with onnxruntime
   `quantize_dynamic` (weights QInt8). Frozen: never fine-tuned in A1. Input is `"query: " + prompt`,
   truncated to 128 tokens; mean pooling, L2 normalised, 384 dimensions.
2. Sensitivity head: multinomial logistic regression (scikit-learn, `class_weight="balanced"`), C chosen
   on validation from {0.1, 1, 10}, then temperature-scaled on validation. Exported as a 3-node ONNX graph
   (`Gemm` → `Div` → `Softmax`), checked against the numpy head on every run.
3. Decision rule: `restricted` if p(restricted) ≥ t, else the argmax of the other three. t is chosen on
   validation as the largest value giving restricted recall ≥ 0.97 in every gated language.
4. Category head: same embeddings, logistic regression, argmax. Report-only.

The int8 encoder is used for training, scoring and timing alike, so the reported numbers are for the
model that would ship.

## Training data

`DATASET_CARD.md`: synthetic only, 44 training families, 5,280 examples; no customer data.

## Evaluation

Frozen test split, 18 held-out families, 2,160 examples. Targets were fixed in `targets.json` before
measuring and are not moved afterwards. The latest CI numbers are in `reports/results.md`, with
`reports/calibration.md` and `reports/error_analysis.md`; the PR description holds the run link.

| Target (gated languages: en, hi, hi_latn, ar) | Threshold |
|---|---|
| Restricted recall, per language (point estimate; Wilson and family-cluster 95% intervals reported) | ≥ 0.95 |
| Restricted precision, per language | ≥ 0.80 |
| Sensitivity macro F1, per language | strictly above the ported rules |
| p95 latency, one prompt, CPU, tokenisation + int8 encoder + head | < 150 ms |

## Limits and risks

- Synthetic, single-author data; Hindi, Arabic, Assamese and Bengali phrasing is awaiting native-speaker
  review. Results on real prompts will differ and are unmeasured.
- A miss is the costly error (a restricted prompt routed outside). The threshold favours recall; the
  price is more prompts held back as restricted.
- Long prompts are truncated at 128 tokens; sensitive content after that point is not seen.
- Not for decisions about people. It labels prompts for routing only.

## Not done in A1

Fine-tuning (only if this baseline misses the targets), serving, shadow-mode comparison on live traffic,
dialect coverage.
