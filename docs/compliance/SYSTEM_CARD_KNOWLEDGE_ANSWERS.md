# System card: knowledge answers

Version 1.1, 24 December 2026. Approved by the founder on 24 December 2026. Use case UC01. Self-assessed, with AI help. Not independent.

## What it is

A signed-in user asks a question. The system finds passages in documents that user may read, and replies with sources and a confidence score.

| Item | Detail |
|---|---|
| Intended use | Finding and summarising an organisation's own documents |
| Do not use for | Medical, legal, employment or benefit decisions |
| Users | Signed-in staff of a customer organisation |
| Model | Groq gpt-oss when configured. Otherwise the reply is an extract, with no model |
| Input | The question, earlier questions, document titles and excerpts |
| Output | An answer or extract, its sources, a confidence score and a review flag |
| Human check | Weakly supported answers are flagged. A reviewer can approve or reject them |

## How to read an answer

- **Sources** show where the answer came from. Open them before acting on it.
- **Confidence** describes how well the passages matched the question. It is not the chance that the answer is right.
- **Needs review** means support was weak. Treat it as unanswered until someone checks it.

## Measured results

All results are from CI on synthetic, English data written by one author. The newer retrieval was recorded as **off in production**, so they do not describe live answers.

| Test | Result |
|---|---|
| A correct source in the top five | 74 of 75 questions |
| Declined when the documents had no answer | 5 of 16 |
| Declined or asked for review in those cases | 14 of 16 |
| Leaks between tenants or to unauthorised users | 0 |

Source: `docs/readiness/RAG_RETRIEVAL_QUALITY_CLOSEOUT_2026_11_25.md`.

## Known limits

- It can answer when the documents do not hold the answer.
- The quality of generated wording is not measured.
- Languages other than English are not tested.
- Handling of sensitive text is being improved. Detail withheld.

See also the [impact assessment](IMPACT_ASSESSMENT_KNOWLEDGE_ANSWERS.md) and [measures](AI_MEASURES.md).
