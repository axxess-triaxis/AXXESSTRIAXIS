# AI measures and published limits

Version 1.1, 24 December 2026. The founder approved the targets and the limits on 24 December 2026. Self-assessed, with AI help. Not independent.

## Measures for the main risks

| Risk | Measure | Target | Latest result | Where measured |
|---|---|---|---|---|
| Wrong document found | Correct source in the top five | CI minimum, already enforced | 74 of 75 | CI, synthetic |
| Another tenant's content shown | Leaks in the retrieval test | 0, already enforced | 0 | CI, synthetic |
| N01: answers without support | Declined or flagged when no answer exists | 95%, approved | 14 of 16 (88%) | CI, synthetic |
| N01: unsupported wording | Sampled answers where every claim is in the sources | 95%, approved | Not measured | None |
| J09: agent acts without consent | Critical actions run without a confirmation | 0, approved | Tested in CI; no live count | CI |
| J02: agent uses a disabled tool | Refused calls to disabled tools | 100%, approved | Tested in CI; no live count | CI |
| Agent misuse through hostile text | Hostile instructions that led to an action | 0, approved | Tested in CI; no live count | CI |
| N06: too much trust | Share of reviewed answers that were changed or rejected | Track the trend first | Not measured | None |

"Not measured" is a gap, not a pass.

## Parts that missed their targets

The prompt classifier is an experiment and is **not deployed**. These are its results on synthetic test data.

| Language | Restricted prompts caught | Target 95% | Precision | Target 80% |
|---|---|---|---|---|
| English | 100% | Met | 69.6% | Missed |
| Hindi | 94.4% | Missed | 65.7% | Missed |
| Hindi in Latin script | 98.6% | Met | 58.9% | Missed |
| Arabic | 100% | Met | 56.9% | Missed |
| Assamese | 75.0% | Report only | 52.9% | Report only |
| Bengali | 83.3% | Report only | 57.1% | Report only |

**Limits that follow from this:**

1. Do not use the classifier to block or allow live prompts.
2. Do not claim equal protection across languages.
3. Low precision means many ordinary prompts would be flagged by mistake.
4. Retest on data checked by native speakers before any of these limits is lifted.

Source: `workers/nlp-classifier/reports/results.md`.

## Review

Record new results here with the date and commit. Keep old results.
