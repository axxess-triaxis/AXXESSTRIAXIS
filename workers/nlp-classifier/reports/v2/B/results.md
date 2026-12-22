# Frozen test split: results

Model scored: multi-task fine-tuned e5 (FINETUNE_V2.md, candidate B).

Targets v2 (fixed 2026-12-07, before measuring). Restricted threshold 0.05 and temperature 1.557 were chosen on validation before the test split was read.

| Lang | Gate | n | n restricted | Restricted recall: rules | Restricted recall: model [Wilson 95%] [family-cluster 95%] | Restricted precision: rules | model | Macro F1: rules | model | Category macro F1: rules | model |
|---|---|---|---|---|---|---|---|---|---|---|---|
| en | gated | 360 | 144 | 0.000 | 0.965 [0.921, 0.985] [0.910, 1.000] | 0.000 | 0.946 | 0.153 | 0.886 | 0.886 | 0.580 |
| hi | gated | 360 | 144 | 0.000 | 0.931 [0.877, 0.962] [0.806, 1.000] | 0.000 | 0.817 | 0.083 | 0.783 | 0.097 | 0.553 |
| hi_latn | gated | 360 | 144 | 0.000 | 0.972 [0.931, 0.989] [0.924, 1.000] | 0.000 | 0.737 | 0.153 | 0.734 | 0.676 | 0.512 |
| ar | gated | 360 | 144 | 0.000 | 0.833 [0.764, 0.885] [0.653, 0.979] | 0.000 | 0.784 | 0.083 | 0.651 | 0.097 | 0.480 |
| as | report-only | 360 | 144 | 0.000 | 0.868 [0.803, 0.914] [0.667, 1.000] | 0.000 | 0.781 | 0.083 | 0.765 | 0.097 | 0.543 |
| bn | report-only | 360 | 144 | 0.000 | 0.944 [0.894, 0.972] [0.847, 1.000] | 0.000 | 0.800 | 0.083 | 0.807 | 0.097 | 0.583 |

Latency, one prompt at a time (tokenisation + int8 encoder + ONNX head, batch size 1, 200 prompts, 4 CPUs, onnxruntime 1.32.0): p50 8.0 ms, p95 11.9 ms, max 22.1 ms. Target: p95 under 150 ms.

## Gate

- FAIL: hi: restricted recall 0.9306 < 0.95
- FAIL: hi_latn: restricted precision 0.7368 < 0.8
- FAIL: ar: restricted recall 0.8333 < 0.95
- FAIL: ar: restricted precision 0.7843 < 0.8
