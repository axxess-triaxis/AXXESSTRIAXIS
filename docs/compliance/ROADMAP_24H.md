# 24-hour roadmap

Version 1.1, counts refreshed 2026-12-24. Built from [GAP_ASSESSMENT.md](GAP_ASSESSMENT.md) at commit `0a5ac22`.

The aim is to move as many **Partial** rows as possible to Met in one day, without counting a new document as a working control.

## Best case

Today:

| Framework | Met | Partial | Gap | Not applicable | Total |
|---|---|---|---|---|---|
| NIST AI RMF 1.0 | 7 | 56 | 9 | 0 | 72 |
| ISO/IEC 42001 clauses | 0 | 6 | 1 | 0 | 7 |
| ISO/IEC 42001 Annex A | 2 | 31 | 5 | 0 | 38 |
| SOC 2 Security | 3 | 27 | 3 | 0 | 33 |
| **All** | **12** | **120** | **18** | **0** | **150** |

After 24 hours, **only if** every item is finished, every founder step is done and each record exists:

| Framework | Met | Partial | Gap | Not applicable | Total |
|---|---|---|---|---|---|
| NIST AI RMF 1.0 | 31 | 35 | 6 | 0 | 72 |
| ISO/IEC 42001 clauses | 0 | 7 | 0 | 0 | 7 |
| ISO/IEC 42001 Annex A | 15 | 23 | 0 | 0 | 38 |
| SOC 2 Security | 13 | 18 | 2 | 0 | 33 |
| **All** | **59** | **83** | **8** | **0** | **150** |

This is a ceiling, not a forecast. 47 rows could move from Partial to Met, 0 from Gap to Met and 10 from Gap to Partial. No status changes until its record is checked.

Drafts for R02 to R05 now exist, which moved 11 rows from Gap to Partial. The founder approved the risk tolerance, scales and scoring rules on 2026-12-24. The other founder steps are still open, so none has reached Met.

## Rules

- A policy or plan written today moves a row to Partial at most.
- A row becomes Met only when something was completed: a filled register, a finished assessment, an exercise or a dated check.
- Results from CI or a non-production copy do not prove a live control.
- Nothing is backdated. If a founder step is missed, the row keeps today's status.

## Work items, in order of Partial rows gained

| Item | What | Founder step | Done when | Partial to Met | Gap to Met | Gap to Partial |
|---|---|---|---|---|---|---|
| R03 | Risk criteria and re-scored register | Founder sets tolerance | Every July risk has likelihood, impact, owner, decision and today's status; fraud and hard-to-measure risks are covered | 11 | 0 | 0 |
| R02 | AI use-case register | Founder confirms purpose and users | One real entry per live AI feature found in code, with risk tier, scope and a proceed or stop decision | 9 | 0 | 0 |
| R04 | Impact assessment for the highest-risk use | Founder reviews and signs | One completed assessment: people, society, cost of errors, non-AI option, remaining risk | 9 | 0 | 0 |
| R05 | Supplier inventory and review | Founder supplies account list | Every supplier in code is listed with data, duties and a dated review of its public assurance page | 7 | 0 | 0 |
| R06 | Correct overstated documents | None | Wording in the mismatch table is applied, and each statement is checked against code | 4 | 0 | 0 |
| R07 | Incident exercise and first review | Founder takes part, about an hour | A dated tabletop record with decisions, times, a user-notice template and lessons | 3 | 0 | 1 |
| R15 | User notice and system card | Founder approves wording | One system card for the main AI feature; notice text ready beside AI answers | 2 | 0 | 0 |
| R09 | Agent off switch and failure exercise | Founder approves the plan | A failing test first, then one switch that stops every agent path; one supplier-failure exercise recorded | 1 | 0 | 0 |
| R17 | Security settings check | Founder decides on blocking checks | Dated check of live transport security; open findings triaged privately; the non-blocking check fixed or accepted | 1 | 0 | 0 |
| R01 | AI and security policy | Founder approves | One-page AI policy and a short security policy, with prohibited uses and a review date | 0 | 0 | 3 |
| R19 | Access review and production check | Founder runs read-only checks | Dated list of who has access, and the 6 November state answered yes or no | 0 | 0 | 0 |
| R18 | Restore drill | Founder supplies a non-production copy | One restore from backup with timings and row checks | 0 | 0 | 0 |
| R12 | Language bias report | None | Existing results by language published with limits, plus a test plan | 0 | 0 | 0 |
| R11 | Prompt-injection tests | Founder approves any model cost | A test suite against stubbed models in CI; a live-model run only if approved | 0 | 0 | 0 |
| R10 | AI monitoring plan | None | Named measures, thresholds, owner and first dated reading, if data exists | 0 | 0 | 0 |
| R08 | Concerns and feedback route | Founder names a contact | A public way to report harm, with response times | 0 | 0 | 1 |
| R13 | AI management system pack | Founder approves scope | Scope, objectives and a statement of applicability for 38 controls | 0 | 0 | 2 |
| R14 | Data and service closure record | Founder confirms each line | Procedure, plus a list of data and services marked Done, Pending or Unknown | 0 | 0 | 2 |
| R16 | Outside reviewer and management review | Founder finds the reviewer | A reviewer is asked to re-test 20 rows; one management review is recorded | 0 | 0 | 1 |

## Schedule

Hours run from the founder's go. Document work runs alongside the founder's steps.

| Hours | Work | Founder |
|---|---|---|
| 0 to 2 | R06. Send all founder questions in one batch | Answer the questions; set risk tolerance |
| 2 to 6 | R02, R03, R05 | Confirm AI uses, suppliers and risk decisions |
| 6 to 9 | R04, R15 | Review and sign the impact assessment |
| 9 to 11 | R07 | Take part in the incident exercise |
| 11 to 18 | R12, R10, R11 with stubs, and drafts of R01, R08 and R13 | Rest |
| 18 to 21 | R09, R17, R18, R19 | Run the read-only checks; supply the non-production copy |
| 21 to 23 | R14, R16, and approvals for R01, R08 and R13 | Approve or reject; ask the outside reviewer |
| 23 to 24 | Re-score, try to disprove 20 rows, regenerate the counts | Read every changed status |

If time runs short, drop work from the bottom of the item table. R02 to R07 give most of the gain.

## Partial rows that could become Met

| Item | Rows |
|---|---|
| R03 | GOVERN 1.3, GOVERN 1.4, MAP 1.5, MAP 5.1, MEASURE 3.1, MANAGE 1.2, MANAGE 1.3, CC3.2, CC3.3, CC3.4, CC5.1 |
| R02 | GOVERN 1.6, MAP 1.1, MAP 1.4, MAP 2.1, MAP 3.3, MANAGE 1.1, A.4.2, A.4.3, A.9.4 |
| R04 | GOVERN 4.2, MAP 3.1, MAP 3.2, MANAGE 1.4, MANAGE 2.1, A.5.2, A.5.3, A.5.4, A.5.5 |
| R05 | MAP 4.1, MAP 4.2, A.4.4, A.4.5, A.10.2, A.10.3, CC9.2 |
| R06 | MEASURE 2.8, A.8.5, CC2.1, CC2.3 |
| R07 | MANAGE 2.3, CC7.3, CC7.4 |
| R15 | MAP 2.2, A.6.2.7 |
| R09 | GOVERN 6.2 |
| R17 | CC6.7 |

## What one day cannot fix

- **Independence.** One person cannot supply a board, a second approver or an independent assessor.
- **Operation over time.** Regular reviews and monitoring need repeated records.
- **Live proof.** The latest production deploy run failed, so new code cannot be shown working in production.
- **People and skills.** A diverse team, domain experts and training records cannot be created in a day.

Rows with no 24-hour action: GOVERN 2.2, GOVERN 3.1, MAP 1.2, MAP 3.4, MAP 5.2, MEASURE 2.3, MEASURE 4.1, MEASURE 4.2, MANAGE 2.2, A.6.2.5, A.7.4, A.7.6, CC1.2, CC1.3, CC1.4, CC1.5, CC2.2.

## After 24 hours

Connect the hash chain to audit writes, route live prompts through the registry, and monitor answer quality. Each needs its own plan, failing test and pull request.
