# Impact assessment: knowledge answers

Version 1.1, 24 December 2026. Adds effects on society, environmental impact and when to repeat the assessment. Self-assessed by the person who built the system, with AI help. Not independent.

**Status: draft. It is not a completed assessment until the founder reviews and signs it.**

## Why this use

AI voice calling carries more risk to the public, but it is switched off and no real call has been recorded. Knowledge answers is the highest-risk use that has been deployed, because it draws on customers' own documents. Voice calling needs its own assessment before it is switched on.

## What it does

A signed-in user asks a question. The system finds passages in documents that user may read, and replies with sources and a confidence score. A model writes the reply only when one is available; otherwise the reply is an extract.

## Who could be affected

| Group | Possible benefit | Possible harm |
|---|---|---|
| Staff who ask | Faster answers with sources | Acting on a wrong or incomplete answer |
| People named in documents | None directly | Personal details shown or sent more widely than expected |
| Customer organisations | Better use of their records | Confidential content exposed, or poor decisions |
| Speakers of Indian languages | Access in their own language, if it works | Weaker answers and weaker protection than in English |
| Society | Better use of public-interest records | Errors at scale if used for health or public services |

## Effects on society

- **Possible good:** public-interest organisations could find and reuse their own records more easily.
- **Possible harm:** if used for health or public services, a repeated error could reach many people before anyone notices.
- **Fairness:** people who work in Indian languages may get weaker answers, which could widen an existing gap.
- **Work:** staff may check sources less over time. This has not been measured.

## Environmental impact

**Not measured.** No energy, water or carbon figure was found for this use, so none is given.

| Source of impact | What limits it now | What is missing |
|---|---|---|
| Writing an answer with a model | Reply length is capped, and extract-only answers use no model | Number of model calls and tokens for each answer |
| Indexing documents | A small embedding model is used in the newer retrieval | Number of documents indexed again without need |
| Hosting and storage | None found | Hosting region and energy source for each supplier |

The choices with the lowest impact are extract-only answers, the smaller model where quality allows, and indexing a document again only when it changes. To measure impact, record tokens per answer each month and ask suppliers for energy or carbon data.

## What errors would cost

| Error | Example | Impact |
|---|---|---|
| Answers when the documents do not hold the answer | A made-up deadline | 4, major |
| Misses a relevant document | An outdated policy is followed | 3, moderate |
| Shows content to the wrong person in the organisation | A private note is quoted | 4, major |
| Shows one customer's content to another | Confidential records leak | 5, severe |

## Evidence so far

- In a CI test the new retrieval returned a correct source for 74 of 75 and 75 of 76 answerable questions.
- It abstained on 5 of 16 and 10 of 33 questions with no answer in the documents. Counting requests for human review, it handled 14 of 16 and 20 of 33.
- That retrieval was recorded as **off in production**, so these results do not describe live answers.
- A live two-tenant test on 12 August 2026 passed for 6 of 6 resource types.
- Questions outside English were not measured.

Sources: `docs/readiness/RAG_RETRIEVAL_QUALITY_CLOSEOUT_2026_11_25.md` and `docs/readiness/TWO_TENANT_ISOLATION_HARNESS_EXECUTION_2026_08_12.md`.

## Alternatives without AI

| Option | For | Against |
|---|---|---|
| Keyword search with links | Simple, nothing sent to a model, no invented text | Slower, and misses different wording |
| Extract only, no generated text | Already built, and quotes the source | Less readable |
| Ask a colleague | Judgement and context | Slow, and depends on one person |

Extract-only is the safest fallback for sensitive documents.

## Controls in place

- Documents are filtered by the user's access before retrieval.
- Rows are checked against the organisation, and a mismatch stops the request.
- Low-confidence and weakly supported answers are flagged for review.
- Each answer shows its sources, and answers are recorded for audit.

## Remaining risk

| Risk | Register entry | Score today |
|---|---|---|
| Sensitive text reaches an outside model | J11 | 16, High. Detail withheld |
| Answers without support in the documents | N01 | 16, High |
| Weaker protection in Indian languages | N02 | 12, High |
| Too much trust in answers | N06 | 12, High |
| Cross-tenant exposure in the web app | J05a | 5, High because the impact is severe |

## Recommendation

**Proceed with limits, if the founder agrees:**

1. Do not use it for medical, legal, employment or benefit decisions.
2. Keep restricted documents out until J11 is treated.
3. Show a short warning beside each answer that it may be wrong.
4. Tell users that languages other than English are not tested.
5. Measure live answer quality before widening access.

## When to assess again

Repeat this assessment before the use reaches a new group or purpose, when the model or retrieval method changes, after a harmful incident, or after 12 months. Do the same for any other high-tier use before it is switched on. This is a proposal, not an approved process.

## Consultation

No affected user has been consulted yet.

## Sign-off

| Item | Entry |
|---|---|
| Founder decision | Awaiting founder |
| Name and date | Awaiting founder |
| Next review | Awaiting founder |
