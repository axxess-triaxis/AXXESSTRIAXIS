# Frozen test split: results

Targets v1 (fixed 2026-12-07, before measuring). Restricted threshold 0.10 and temperature 0.922 were chosen on validation before the test split was read.

| Lang | Gate | n | n restricted | Restricted recall: rules | Restricted recall: model [Wilson 95%] [family-cluster 95%] | Restricted precision: rules | model | Macro F1: rules | model | Category macro F1: rules | model |
|---|---|---|---|---|---|---|---|---|---|---|---|
| en | gated | 432 | 144 | 0.083 | 1.000 [0.974, 1.000] [1.000, 1.000] | 0.200 | 0.696 | 0.138 | 0.729 | 0.868 | 0.993 |
| hi | gated | 432 | 144 | 0.000 | 0.944 [0.894, 0.972] [0.833, 1.000] | 0.000 | 0.657 | 0.091 | 0.728 | 0.097 | 1.000 |
| hi_latn | gated | 432 | 144 | 0.000 | 0.986 [0.951, 0.996] [0.965, 1.000] | 0.000 | 0.589 | 0.061 | 0.690 | 0.792 | 0.998 |
| ar | gated | 432 | 144 | 0.000 | 1.000 [0.974, 1.000] [1.000, 1.000] | 0.000 | 0.569 | 0.091 | 0.593 | 0.097 | 0.998 |
| as | report-only | 216 | 72 | 0.000 | 0.750 [0.639, 0.836] [0.500, 1.000] | 0.000 | 0.529 | 0.091 | 0.460 | 0.097 | 0.991 |
| bn | report-only | 216 | 72 | 0.000 | 0.833 [0.731, 0.902] [0.500, 1.000] | 0.000 | 0.571 | 0.091 | 0.543 | 0.097 | 0.995 |

Latency, one prompt at a time (tokenisation + int8 encoder + ONNX head, batch size 1, 200 prompts, 4 CPUs, onnxruntime 1.32.0): p50 7.2 ms, p95 10.5 ms, max 15.7 ms. Target: p95 under 150 ms.

## Gate

- FAIL: en: restricted precision 0.6957 < 0.8
- FAIL: hi: restricted recall 0.9444 < 0.95
- FAIL: hi: restricted precision 0.6570 < 0.8
- FAIL: hi_latn: restricted precision 0.5892 < 0.8
- FAIL: ar: restricted precision 0.5692 < 0.8
