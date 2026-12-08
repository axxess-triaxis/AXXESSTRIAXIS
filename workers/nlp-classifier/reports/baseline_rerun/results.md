# Frozen test split: results

Model scored: frozen e5 + logistic regression (baseline 2).

Targets v1 (fixed 2026-12-07, before measuring). Restricted threshold 0.12 and temperature 0.939 were chosen on validation before the test split was read.

| Lang | Gate | n | n restricted | Restricted recall: rules | Restricted recall: model [Wilson 95%] [family-cluster 95%] | Restricted precision: rules | model | Macro F1: rules | model | Category macro F1: rules | model |
|---|---|---|---|---|---|---|---|---|---|---|---|
| en | gated | 432 | 144 | 0.083 | 0.986 [0.951, 0.996] [0.958, 1.000] | 0.200 | 0.693 | 0.138 | 0.728 | 0.868 | 0.993 |
| hi | gated | 432 | 144 | 0.000 | 0.944 [0.894, 0.972] [0.833, 1.000] | 0.000 | 0.697 | 0.091 | 0.758 | 0.097 | 1.000 |
| hi_latn | gated | 432 | 144 | 0.000 | 0.993 [0.962, 0.999] [0.979, 1.000] | 0.000 | 0.619 | 0.061 | 0.691 | 0.792 | 0.998 |
| ar | gated | 432 | 144 | 0.000 | 1.000 [0.974, 1.000] [1.000, 1.000] | 0.000 | 0.585 | 0.091 | 0.621 | 0.097 | 0.995 |
| as | report-only | 216 | 72 | 0.000 | 0.694 [0.580, 0.789] [0.389, 1.000] | 0.000 | 0.549 | 0.091 | 0.501 | 0.097 | 0.995 |
| bn | report-only | 216 | 72 | 0.000 | 0.833 [0.731, 0.902] [0.500, 1.000] | 0.000 | 0.588 | 0.091 | 0.538 | 0.097 | 0.995 |

Latency, one prompt at a time (tokenisation + int8 encoder + ONNX head, batch size 1, 200 prompts, 4 CPUs, onnxruntime 1.32.0): p50 3.8 ms, p95 5.6 ms, max 16.9 ms. Target: p95 under 150 ms.

## Gate

- FAIL: en: restricted precision 0.6927 < 0.8
- FAIL: hi: restricted recall 0.9444 < 0.95
- FAIL: hi: restricted precision 0.6974 < 0.8
- FAIL: hi_latn: restricted precision 0.6190 < 0.8
- FAIL: ar: restricted precision 0.5854 < 0.8
