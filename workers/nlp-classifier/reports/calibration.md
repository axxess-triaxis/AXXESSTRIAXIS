# Calibration (frozen test split)

Temperature scaling fitted on validation only (train.py). ECE uses 10 equal-width bins of the top-class probability.

- Temperature: 0.922
- ECE before temperature scaling: 0.0404
- ECE after temperature scaling: 0.0347

| Confidence bin | n | Mean confidence | Accuracy |
|---|---|---|---|
| 0.2-0.3 | 5 | 0.286 | 0.600 |
| 0.3-0.4 | 74 | 0.369 | 0.459 |
| 0.4-0.5 | 245 | 0.454 | 0.502 |
| 0.5-0.6 | 251 | 0.546 | 0.518 |
| 0.6-0.7 | 253 | 0.649 | 0.696 |
| 0.7-0.8 | 241 | 0.752 | 0.726 |
| 0.8-0.9 | 315 | 0.854 | 0.911 |
| 0.9-1.0 | 776 | 0.962 | 0.977 |
