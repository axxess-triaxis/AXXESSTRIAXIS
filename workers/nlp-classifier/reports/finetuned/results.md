# Frozen test split: results

Model scored: fine-tuned e5 (FINETUNE.md).

Targets v1 (fixed 2026-12-07, before measuring). Restricted threshold 0.75 and temperature 1.328 were chosen on validation before the test split was read.

| Lang | Gate | n | n restricted | Restricted recall: rules | Restricted recall: model [Wilson 95%] [family-cluster 95%] | Restricted precision: rules | model | Macro F1: rules | model | Category macro F1: rules | model |
|---|---|---|---|---|---|---|---|---|---|---|---|
| en | gated | 432 | 144 | 0.083 | 0.944 [0.894, 0.972] [0.847, 1.000] | 0.200 | 1.000 | 0.138 | 0.842 | 0.868 | 0.214 |
| hi | gated | 432 | 144 | 0.000 | 0.757 [0.681, 0.820] [0.507, 1.000] | 0.000 | 0.932 | 0.091 | 0.809 | 0.097 | 0.164 |
| hi_latn | gated | 432 | 144 | 0.000 | 0.833 [0.764, 0.885] [0.611, 1.000] | 0.000 | 0.984 | 0.061 | 0.770 | 0.792 | 0.144 |
| ar | gated | 432 | 144 | 0.000 | 0.812 [0.741, 0.868] [0.604, 1.000] | 0.000 | 0.967 | 0.091 | 0.840 | 0.097 | 0.194 |
| as | report-only | 216 | 72 | 0.000 | 0.694 [0.580, 0.789] [0.333, 1.000] | 0.000 | 1.000 | 0.091 | 0.692 | 0.097 | 0.126 |
| bn | report-only | 216 | 72 | 0.000 | 0.736 [0.624, 0.824] [0.403, 1.000] | 0.000 | 1.000 | 0.091 | 0.742 | 0.097 | 0.118 |

Latency, one prompt at a time (tokenisation + int8 encoder + ONNX head, batch size 1, 200 prompts, 4 CPUs, onnxruntime 1.32.0): p50 7.1 ms, p95 10.5 ms, max 15.5 ms. Target: p95 under 150 ms.

## Gate

- FAIL: en: restricted recall 0.9444 < 0.95
- FAIL: hi: restricted recall 0.7569 < 0.95
- FAIL: hi_latn: restricted recall 0.8333 < 0.95
- FAIL: ar: restricted recall 0.8125 < 0.95
