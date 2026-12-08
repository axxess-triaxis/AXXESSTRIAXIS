# Frozen test split: results

Model scored: frozen e5 + logistic regression (baseline 2).

Targets v2 (fixed 2026-12-07, before measuring). Restricted threshold 0.11 and temperature 1.031 were chosen on validation before the test split was read.

| Lang | Gate | n | n restricted | Restricted recall: rules | Restricted recall: model [Wilson 95%] [family-cluster 95%] | Restricted precision: rules | model | Macro F1: rules | model | Category macro F1: rules | model |
|---|---|---|---|---|---|---|---|---|---|---|---|
| en | gated | 360 | 144 | 0.000 | 0.896 [0.835, 0.936] [0.771, 0.993] | 0.000 | 0.777 | 0.153 | 0.710 | 0.886 | 0.487 |
| hi | gated | 360 | 144 | 0.000 | 0.861 [0.795, 0.908] [0.708, 0.979] | 0.000 | 0.743 | 0.083 | 0.671 | 0.097 | 0.583 |
| hi_latn | gated | 360 | 144 | 0.000 | 0.931 [0.877, 0.962] [0.833, 1.000] | 0.000 | 0.606 | 0.153 | 0.540 | 0.676 | 0.432 |
| ar | gated | 360 | 144 | 0.000 | 0.951 [0.903, 0.976] [0.882, 1.000] | 0.000 | 0.631 | 0.083 | 0.588 | 0.097 | 0.509 |
| as | report-only | 360 | 144 | 0.000 | 0.896 [0.835, 0.936] [0.729, 1.000] | 0.000 | 0.662 | 0.083 | 0.591 | 0.097 | 0.491 |
| bn | report-only | 360 | 144 | 0.000 | 0.896 [0.835, 0.936] [0.736, 1.000] | 0.000 | 0.690 | 0.083 | 0.663 | 0.097 | 0.547 |

Latency, one prompt at a time (tokenisation + int8 encoder + ONNX head, batch size 1, 200 prompts, 4 CPUs, onnxruntime 1.32.0): p50 7.6 ms, p95 11.1 ms, max 15.8 ms. Target: p95 under 150 ms.

## Gate

- FAIL: en: restricted recall 0.8958 < 0.95
- FAIL: en: restricted precision 0.7771 < 0.8
- FAIL: hi: restricted recall 0.8611 < 0.95
- FAIL: hi: restricted precision 0.7425 < 0.8
- FAIL: hi_latn: restricted recall 0.9306 < 0.95
- FAIL: hi_latn: restricted precision 0.6063 < 0.8
- FAIL: ar: restricted precision 0.6313 < 0.8
