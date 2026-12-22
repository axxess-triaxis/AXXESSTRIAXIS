# Calibration (frozen test split)

Temperature scaling fitted on validation only (train.py). ECE uses 10 equal-width bins of the top-class probability.

- Temperature: 1.557
- ECE before temperature scaling: 0.1489
- ECE after temperature scaling: 0.1039

| Confidence bin | n | Mean confidence | Accuracy |
|---|---|---|---|
| 0.3-0.4 | 2 | 0.387 | 0.000 |
| 0.4-0.5 | 39 | 0.473 | 0.385 |
| 0.5-0.6 | 102 | 0.547 | 0.422 |
| 0.6-0.7 | 79 | 0.648 | 0.544 |
| 0.7-0.8 | 130 | 0.752 | 0.638 |
| 0.8-0.9 | 214 | 0.853 | 0.696 |
| 0.9-1.0 | 1594 | 0.971 | 0.876 |
