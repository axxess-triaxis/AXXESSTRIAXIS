# Calibration (frozen test split)

Temperature scaling fitted on validation only (train.py). ECE uses 10 equal-width bins of the top-class probability.

- Temperature: 1.031
- ECE before temperature scaling: 0.0900
- ECE after temperature scaling: 0.0843

| Confidence bin | n | Mean confidence | Accuracy |
|---|---|---|---|
| 0.2-0.3 | 2 | 0.295 | 0.000 |
| 0.3-0.4 | 43 | 0.362 | 0.302 |
| 0.4-0.5 | 181 | 0.455 | 0.409 |
| 0.5-0.6 | 251 | 0.549 | 0.430 |
| 0.6-0.7 | 218 | 0.652 | 0.546 |
| 0.7-0.8 | 250 | 0.752 | 0.660 |
| 0.8-0.9 | 287 | 0.850 | 0.732 |
| 0.9-1.0 | 928 | 0.968 | 0.903 |
