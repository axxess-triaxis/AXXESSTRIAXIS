# Data used to build and test AI

Version 1.0, first issue. 24 December 2026. AXXESS does not train the language models it uses. This page covers data used to build, tune or test AI features. Self-assessed, with AI help. Not independent.

| Data | Used for | Source | Personal data | Versioned | Main limits |
|---|---|---|---|---|---|
| Classifier dataset | Training and testing the experimental classifier | Synthetic | None intended | Yes, with a [dataset card](../../workers/nlp-classifier/DATASET_CARD.md) | No native-speaker review |
| Retrieval test set | Testing document search | Synthetic: 56 documents and 108 questions | None intended | Yes, as a numbered version | One author; English only; small |
| Customer documents | Answering that customer's questions, not training | The customer | Likely | By document version | Labels depend on the person who uploads |
| Lead discovery pages | Finding business contacts, not training | Public web pages | Yes | No | Lawful basis and retention are undecided |

## Rules, proposed

1. Do not use customer documents or prompts to train, tune or test a model without written permission.
2. Prefer synthetic data for tests, and say so beside every result.
3. Record the source, author, languages and limits of each dataset.
4. Freeze a test set before measuring. Publish a new version when it changes.
5. Remove personal details before data is used for testing.

The founder has not approved these rules yet. Retention targets are in [Data Retention](../DATA_RETENTION.md).
