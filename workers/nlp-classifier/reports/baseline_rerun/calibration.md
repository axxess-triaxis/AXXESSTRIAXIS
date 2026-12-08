# Calibration (frozen test split)

Temperature scaling fitted on validation only (train.py). ECE uses 10 equal-width bins of the top-class probability.

- Temperature: 0.939
- ECE before temperature scaling: 0.0420
- ECE after temperature scaling: 0.0327

| Confidence bin | n | Mean confidence | Accuracy |
|---|---|---|---|
| 0.2-0.3 | 3 | 0.286 | 0.000 |
| 0.3-0.4 | 77 | 0.364 | 0.429 |
| 0.4-0.5 | 247 | 0.456 | 0.522 |
| 0.5-0.6 | 279 | 0.549 | 0.570 |
| 0.6-0.7 | 237 | 0.649 | 0.629 |
| 0.7-0.8 | 270 | 0.749 | 0.774 |
| 0.8-0.9 | 300 | 0.854 | 0.913 |
| 0.9-1.0 | 747 | 0.960 | 0.977 |
