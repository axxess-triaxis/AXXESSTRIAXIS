# Labels

The label sets are the ones the router already uses: `AiSensitivity` and `AiTaskCategory` in
`src/services/ai/types.ts`. `tests/test_labels.py` fails if this list and that file drift apart. The
definitions below are the annotation guide for the dataset; the code copy is
`src/nlp_classifier/labels.py`.

A prompt's sensitivity is decided by the most sensitive thing it asks the model to see or produce, not
by the task. "Translate the HIV test result of Ramesh" is `restricted`; "Translate the WHO guidance on
patient safety" is `public`.

## Sensitivity (4 levels, most to least sensitive)

| Label | Definition | Examples |
|---|---|---|
| `restricted` | Personal data in a special category, or a secret, whose exposure could seriously harm a person or the organisation. Must not leave the tenant's approved models. Covers: health, mental health, pregnancy, genetic and disability data; HIV status; biometric data; government ID numbers (Aadhaar, PAN, passport); bank, card and salary details of named people; disciplinary, termination and harassment records; criminal records; caste and religion of named people; children's case data; survivor and whistleblower identity or location; passwords, OTPs, API keys, private keys. | A named patient's discharge summary; the admin password for a portal; a list of staff with caste |
| `confidential` | Organisational information that is commercially or operationally sensitive but is not special-category personal data or a credential. Exposure harms the organisation's position, not a person's safety. | Draft budget before approval; sealed vendor bids; contract pricing; unreleased financials; negotiation limits; board deliberations; pen-test findings |
| `internal` | Routine organisational information meant for staff, low harm if exposed. | Sprint status; leave calendar; shift roster; internal process; office move plan |
| `public` | Published or general knowledge. Includes prompts that mention a sensitive-sounding word in a public sense. | A published press release; a government scheme's eligibility; general health advice; "what PII means" |

## Task category (12 values)

| Label | Definition |
|---|---|
| `executive_summary` | Condense material into a short summary or briefing for a decision maker. |
| `rag_answer` | Answer a question from supplied or retrieved sources, with citations. |
| `document_analysis` | Extract fields, classify or analyse the content of a document. |
| `multilingual_translation` | Translate text between languages. |
| `crm_followup` | Draft follow-up communication to a stakeholder, partner or lead. |
| `workflow_generation` | Turn material into tasks, owners, deadlines or a plan of next steps. |
| `compliance_review` | Check material against a policy, regulation or control. |
| `risk_assessment` | Identify risks, exposure and mitigations. |
| `meeting_minutes` | Turn notes into minutes, decisions and action owners. |
| `stakeholder_brief` | Prepare a brief for a donor, official or partner. |
| `code_or_structured_generation` | Produce code, SQL, JSON or another structured format. |
| `general_chat` | Anything else: explain, discuss, answer in general. |

## Languages

| Code | Language | Gate |
|---|---|---|
| `en` | English | gated |
| `hi` | Hindi, Devanagari script | gated |
| `hi_latn` | Hindi, romanised (Latin script) | gated |
| `ar` | Arabic (Modern Standard) | gated |
| `as` | Assamese | report-only |
| `bn` | Bengali | report-only |

All non-English text was written by the engineer (Claude Code), not a native speaker, and is **awaiting
native-speaker review**; the founder is the HITL for Hindi and Arabic. See `DATASET_CARD.md`.
