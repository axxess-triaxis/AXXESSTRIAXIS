# Gap assessment

Version 1.9, updated 2026-12-24. Versions 1.0 to 1.8 are from the same day. Code evidence read at commit [`0a5ac22`](https://github.com/axxess-triaxis/AXXESSTRIAXIS/commit/0a5ac2243de3564d4af0513771a1b1c45e33bd71).

This is a **self-assessment**, drafted with Claude Code for the person who built the system. It is not independent, it is not an audit, and it makes no claim of conformity with any framework. Every status is a claim to be tested again in the control matrix.

## Counts

| Framework | Met | Partial | Gap | Not applicable | Total |
|---|---|---|---|---|---|
| NIST AI RMF 1.0 | 15 | 48 | 9 | 0 | 72 |
| ISO/IEC 42001 clauses | 0 | 6 | 1 | 0 | 7 |
| ISO/IEC 42001 Annex A | 6 | 28 | 4 | 0 | 38 |
| SOC 2 Security | 7 | 23 | 3 | 0 | 33 |
| **All** | **28** | **105** | **17** | **0** | **150** |

The [baseline of 24 December 2026](BASELINE_2026_12_24.md) was 12 Met, 120 Partial and 18 Gap. Results are compared with it.

NIST AI RMF by function:

| Function | Met | Partial | Gap | Total |
|---|---|---|---|---|
| Govern | 3 | 13 | 3 | 19 |
| Map | 1 | 15 | 2 | 18 |
| Measure | 5 | 13 | 4 | 22 |
| Manage | 0 | 13 | 0 | 13 |

## What changed in version 1.9

The founder reviewed the 9 AI uses, the hosting list and four target dates on 24 December 2026. Seven rows moved from Partial to Met:

- **GOVERN 1.6, MAP 1.1, MAP 2.1 and MANAGE 1.1:** each AI use has a confirmed purpose, an owner, a decision and a review date.
- **MANAGE 1.2:** all 16 risks being treated are now ordered and dated.
- **A.4.2 and A.4.5:** the resource inventory is confirmed.

MANAGE 1.4 was retested and stays Partial. Three uses have no decision on the remaining risk. The decisions were drafted with AI help and approved together by one person.

## What changed in version 1.8

- **CC7.3 moved from Partial to Met.** All 44 open security alerts were assessed and recorded, following three earlier reviews.
- **A.4.4 moved from Partial to Met.** One inventory lists the AI tools and their exact or permitted versions.
- A.4.2 and A.4.5 stay Partial until the founder confirms the hosting list.

## What changed in version 1.7

- **MANAGE 1.3 moved from Partial to Met.** The founder approved a target date for each of the 12 High risks. The row is about planning the response, not finishing it.
- MANAGE 1.2 stays Partial until the four Medium risks being treated have dates.
- MAP 1.5 stays Partial until the first High risk treatment is finished.

## What changed in version 1.6

- **CC3.2 moved from Partial to Met.** The founder decided the last eight risks: treat J01, J03, J06 and N03, and accept J07, J08, J10 and N07. All 20 now have a decision and an owner.
- MAP 1.5 stays Partial until the 12 High risks have target dates.
- MEASURE 2.9 now has a link beside each answer in the code. It stays Partial until users can see it.

## What changed in version 1.5

- **CC5.2 moved from Partial to Met.** The earlier note was wrong: it said the tenant isolation tests do not block. They also run inside a required check that does.
- CC6.7 has its first dated check. It stays Partial because the check found settings to tighten.
- A.6.2.4 and MEASURE 2.7 have new tests. They stay Partial because no live model was tested.
- A new [Partial to Met roadmap](ROADMAP_TO_MET.md) puts the closest rows first.

## What changed in version 1.4

- The founder approved seven drafts on 2026-12-24: three impact scores, AI measures and targets, classifier limits, the system card, the incident notice plan, data rules and the security policy.
- **No status changed.** Approval shows a document is in force, not that it has been used. The notes on MAP 5.1, MEASURE 1.1, 2.5 and 2.9, MANAGE 4.3, A.7.2, A.8.4 and CC5.3 were updated.
- MEASURE 3.1 and CC3.2 still described only the July risk register. Their notes now describe the December one.

## What changed in version 1.3

- **Partial to Met:** CC2.1, A.8.5 and MEASURE 2.8. The recheck after #725 found ten more admin pages with buttons that did nothing. #728 now disables and labels them, and a search of every product screen found no other claim about a missing control.
- **Still Partial:** CC5.2 and CC6.8. The dependency check blocks since #724, and a test proved it, but other parts are open.
- **UI tests:** #729 runs them hourly and builds an Excel workbook. In the first full report 35 tests passed and 34 were skipped. The skipped ones need a signed-in test account, so these runs cover public and demo pages only. No status changes because of them.

## What changed in version 1.2

| Change | Rows |
|---|---|
| Partial to Met | GOVERN 1.4. The approved risk method has been used and is published |
| Gap to Partial | A.8.4. A notice plan and template are drafted |
| Still Partial, with new evidence | MAP 4.2, MAP 5.1, MEASURE 1.1, MEASURE 2.5, MEASURE 2.8, MEASURE 2.9, MANAGE 1.3, MANAGE 4.3, Clause 10, A.7.2, A.8.5, CC2.1, CC2.3, CC5.3 |

- Nine pull requests, #714 to #720, #722 and #723, were merged on 2026-12-24 with the founder's approval. All their required checks had passed.
- #723 is Stage 1 of the J11 fix. It is tested in CI and not proven live, so the J11 score and all row statuses are unchanged.
- The first full CodeQL scan of the Python code raised 5 code-quality alerts, none with a security severity. #727 fixes them.
- CC2.1, A.8.5 and MEASURE 2.8 wait for #725. CC5.2 and CC6.8 wait for #724. Each will be checked again after its merge.
- The new documents are drafts. None of them makes a row Met without a record of use.

## What changed in version 1.1

11 rows moved from Gap to Partial, because draft documents now exist for them. **No row became Met.** The drafts were in open pull requests at that point, and have since been merged. The founder approved the risk tolerance, scales and scoring rules on 2026-12-24 and decided to treat all 12 High risks. The rest is not confirmed.

| | Met | Partial | Gap |
|---|---|---|---|
| Version 1.0 | 12 | 109 | 29 |
| Version 1.1 | 12 | 120 | 18 |
| Version 1.2 | 13 | 120 | 17 |
| Version 1.3 | 16 | 117 | 17 |
| Version 1.4 | 16 | 117 | 17 |
| Version 1.5 | 17 | 116 | 17 |
| Version 1.6 | 18 | 115 | 17 |
| Version 1.7 | 19 | 114 | 17 |
| Version 1.8 | 21 | 112 | 17 |
| Version 1.9 | 28 | 105 | 17 |

Rows moved: GOVERN 1.6, MAP 1.5, MEASURE 2.12, MEASURE 3.2, A.5.2, A.5.3, A.5.4, A.5.5, A.10.2, CC3.3, CC9.2.

If a draft is rejected, its rows return to Gap. Rows that were already Partial keep their first-pass notes, even where a new draft adds to them.

## Risk board in Power BI

[Open the Power BI risk board](powerbi/README.md) ([project file](powerbi/AXXESS-Risk-Kanban.pbip)). It shows 20 scored AI risks as Kanban cards: 5 untreated, 6 being treated, 4 awaiting live proof and 5 controlled.

The link opens the project files, not a hosted report. Scores are proposed until the founder confirms them, and they do not change any status in this assessment.

## Status definitions

- **Met:** the control exists, and a record shows it operating.
- **Partial:** documented, built or tested, but not in use, incomplete, out of date, or not proven where it has to work.
- **Gap:** no evidence found.

Where two statuses were arguable, the lower one was used. "Proven in" is the highest environment with evidence.

## Method and limits

- Repository files were read at the commit above. Source and script files were searched for imports, to tell working code from code used only by its own test.
- Workflow results, rules and pull request history were read from GitHub on 2026-12-24.
- No production system was opened. Anything that needs production relies on a founder statement until a source artifact is recorded, and is marked that way.
- "None found" means not found in this repository. It does not prove that something does not exist elsewhere.
- Topics are short descriptions in our own words, not the wording of any standard.
- Open security findings are not detailed here. Where that applies, the row says "detail withheld".

## Third-party and platform records

These records are hosted or produced outside this repository, so a reader can check them without relying on our documents. They are **not** independent assurance: the founder configures the tools, and a passing run shows only that the configured checks passed. GitHub may delete old run logs.

| Ref | Source | What it shows | Link |
|---|---|---|---|
| T1 | GitHub Actions, Repository Quality on `0a5ac22` | passed, 2026-12-23 | [open](https://github.com/axxess-triaxis/AXXESSTRIAXIS/actions/runs/51359596907) |
| T2 | GitHub Actions, Security Gates (CodeQL, secret scan, dependency audit) on `0a5ac22` | passed, 2026-12-23 | [open](https://github.com/axxess-triaxis/AXXESSTRIAXIS/actions/runs/51359596133) |
| T3 | SonarCloud, `main` | new-code gate passed; overall reliability A, maintainability A, **security C**; read 2026-12-24 | [open](https://sonarcloud.io/dashboard?id=axxess-triaxis_AXXESSTRIAXIS&branch=main) |
| T4 | GitHub Actions, database access persona tests | passed on a pull request, 2026-12-23 | [open](https://github.com/axxess-triaxis/AXXESSTRIAXIS/actions/runs/51356003432) |
| T5 | GitHub Actions, RAG Release Gate | passed on a pull request, 2026-12-22 | [open](https://github.com/axxess-triaxis/AXXESSTRIAXIS/actions/runs/51150110012) |
| T6 | GitHub Actions, Security Isolation Tests | passed on `main`, 2026-12-07. Advisory, not required | [open](https://github.com/axxess-triaxis/AXXESSTRIAXIS/actions/runs/47838279487) |
| T7 | GitHub Actions, Stack E2E on staging | passed 2026-11-24; the latest scheduled run, 2026-12-21, **failed** ([run](https://github.com/axxess-triaxis/AXXESSTRIAXIS/actions/runs/50722368117)) | [open](https://github.com/axxess-triaxis/AXXESSTRIAXIS/actions/runs/45347097022) |
| T8 | GitHub Actions, Deploy Production | **failed**, 2026-12-22 | [open](https://github.com/axxess-triaxis/AXXESSTRIAXIS/actions/runs/51084918941) |
| T9 | GitHub Actions, Playwright E2E | passed on a pull request, 2026-12-23 | [open](https://github.com/axxess-triaxis/AXXESSTRIAXIS/actions/runs/51356003231) |
| T10 | GitHub ruleset on `main` | active: pull request and six checks required, no approval required; read 2026-12-24 | [open](https://github.com/axxess-triaxis/AXXESSTRIAXIS/rules) |
| T11 | GitHub pull request history | last 40 merged: 0 with an approving review; read 2026-12-24 | [open](https://github.com/axxess-triaxis/AXXESSTRIAXIS/pulls?q=is%3Apr+is%3Amerged) |
| T13 | GitHub Actions, retrieval gate with deliberate breakages | passed, 16 of 16 caught, as recorded in the closeout of 2026-11-25 | [open](https://github.com/axxess-triaxis/AXXESSTRIAXIS/actions/runs/45549466974) |
| V1 | Supabase security page | provider states it has a SOC 2 Type 2 report and ISO 27001 | [open](https://supabase.com/security) |
| V2 | Vercel security page | provider lists SOC 2, ISO 27001 and ISO 42001 | [open](https://vercel.com/security) |
| V3 | Render security page | provider lists SOC 2 Type 2 and ISO 27001 | [open](https://render.com/security) |

V1 to V3 describe the providers' own controls. They do not cover this product, and their reports have not been obtained or reviewed.

Framework sources: [NIST AI RMF](https://www.nist.gov/itl/ai-risk-management-framework), [NIST AI RMF core](https://airc.nist.gov/airmf-resources/airmf/5-sec-core/), [ISO/IEC 42001:2023](https://www.iso.org/standard/81230.html), [AICPA Trust Services Criteria](https://www.aicpa-cima.com/resources/download/2017-trust-services-criteria-with-revised-points-of-focus-2022).

## Known mismatches between documents and code

These are the first-pass findings. The proposed wording was merged in #715 on 2026-12-24 and [rechecked](SECURITY_WORDING_RECHECK_2026_12_24.md).

| | Finding | Result | Proposed wording |
|---|---|---|---|
| a | AI use-case register | **Confirmed.** At the first pass it appeared only as an evidence label in `complianceEngine.ts` and in `docs/COMPLIANCE_ENGINE.md`. The engine itself is imported only by its test. | `docs/COMPLIANCE_ENGINE.md`: "The catalogue names the evidence each control would need. It is not connected to a live route, and not every item it names exists yet. The AI use-case register is a draft." |
| b | Hash-chained audit log | **Confirmed.** `auditIntegrity.ts` is imported only by its test, and nothing was found that writes the hash columns. `SECURITY.md` and `docs/SECURITY_ARCHITECTURE.md` overstate this. | Both: "No row-level policy lets a signed-in user edit or delete an audit entry. A SHA-256 hash-chain module exists and is unit-tested, but it is not connected to audit writes, so the live log is not tamper-evident." |
| c | Prompt registry | **Confirmed.** `src/services/aiGovernance/promptRegistry.ts` is imported only by its test, and no import of `src/services/ai/prompt-registry.ts` was found. | `docs/AI_GOVERNANCE.md`: "A prompt registry module and tables exist. Live prompts do not use them yet, so prompt version and approver are not recorded." |
| d | Erasure and export | **Confirmed.** The routes store a request and a computed plan. Carrying it out is manual. `SECURITY.md` calls this "a real execution engine". | `SECURITY.md`: "Export and deletion requests are recorded with a computed plan. Staff have to carry out the plan by hand; automated execution is not built." |
| e | 6 November access fixes | **Not confirmed.** The code was merged on 9 November. No document was found that confirms the production state. **Founder-stated, 2026-12-24:** the migrations were applied to production. | Source artifact needed. No status changes until one is recorded. |
| f | Newer retrieval | **Confirmed off in production** in the latest record found. It was applied to staging on 27 November. | Wherever retrieval results are quoted: "Measured in CI on synthetic data. The newer retrieval is not active in production." |

Also found:

- `SECURITY.md` says there is no written incident-response plan, but `docs/INCIDENT_RESPONSE.md` is a brief one. Proposed: "A brief procedure exists. It has not been exercised."
- `docs/SECURITY_ARCHITECTURE.md` says the tenant guard is not called by any route or repository. The retrieval workflow now imports it, so that July note is out of date.

## Strongest evidence

1. Retrieval testing that was itself tested: 16 of 16 deliberate breakages were caught (T13).
2. Published poor results: the prompt classifier missed its own targets, and the report says so.
3. A gate that could not fail was found, disclosed and replaced on 24 November.
4. Two test tenants could not read or change each other's data in a live run on 12 August.
5. Scanner findings were reviewed one by one, with a recorded decision for each.

## Biggest gaps

1. The only impact assessment is an unsigned draft for one AI use.
2. The founder owns all 9 AI uses, so no one independent checks those decisions.
3. No independent review: 0 of the last 40 merged pull requests had an approval (T11).
4. The supplier inventory is a draft, and no assurance report has been read.
5. Generated answers are not monitored for quality in production.

## NIST AI RMF 1.0

| Ref | Topic | Status | Proven in | Evidence | Basis and gap | Roadmap |
|---|---|---|---|---|---|---|
| GOVERN 1.1 | Legal and regulatory duties known | **Partial** | design | [SOC2_GDPR_EU_AI_ACT_COMPLIANCE_ROADMAP_2026_09_06.md](/docs/readiness/SOC2_GDPR_EU_AI_ACT_COMPLIANCE_ROADMAP_2026_09_06.md)<br>[complianceEngine.ts](/src/compliance/complianceEngine.ts) | Roadmap and control catalogue exist, but no legal review and no EU AI Act classification. The catalogue module is imported only by its test. | R02 |
| GOVERN 1.2 | Trustworthy AI built into policy | **Partial** | design | [AI_GOVERNANCE.md](/docs/AI_GOVERNANCE.md)<br>[CLAUDE.md](/CLAUDE.md) | AI governance document exists; its approval, prompt and model-policy steps are listed there as unfinished. | R01 |
| GOVERN 1.3 | Effort scaled to risk | **Partial** | local | [AGENTIC_RISK_REGISTER_2026_07_30.md](/docs/readiness/AGENTIC_RISK_REGISTER_2026_07_30.md)<br>[AGENTIC_INFRASTRUCTURE_PHASE1_POLICY_2026_07_30.md](/docs/readiness/AGENTIC_INFRASTRUCTURE_PHASE1_POLICY_2026_07_30.md) | Critical agent tools need approval. Written tolerance levels were approved on 2026-12-24 (#717), and the 12 High risk decisions used them. No treatment has been completed yet. | R03 |
| GOVERN 1.4 | Risk process set out openly | **Met** | design | [AGENTIC_RISK_REGISTER_2026_07_30.md](/docs/readiness/AGENTIC_RISK_REGISTER_2026_07_30.md)<br>[CLAUDE.md](/CLAUDE.md)<br>[RISK_CRITERIA.md](RISK_CRITERIA.md)<br>[RISK_REGISTER.csv](RISK_REGISTER.csv) | Scoring rules are approved and published. 20 risks were scored with them, and the 12 High risks have a dated decision. The July register now points to this method. | R03 |
| GOVERN 1.5 | Monitoring and review planned | **Partial** | design | [AGENTIC_RISK_REGISTER_2026_07_30.md](/docs/readiness/AGENTIC_RISK_REGISTER_2026_07_30.md)<br>[DECISION_OUTCOME_LEDGER.md](/docs/readiness/DECISION_OUTCOME_LEDGER.md) | The July risk register shows no later review. | R03 |
| GOVERN 1.6 | AI system inventory | **Met** | design | [AI_USE_CASE_REGISTER.csv](AI_USE_CASE_REGISTER.csv) | The register lists all 9 AI uses found in the code. On 2026-12-24 the founder confirmed the purpose, users and method of each, took ownership, recorded a decision and set the next review. | R02 |
| GOVERN 1.7 | Safe decommissioning | **Gap** | none | None found | No procedure or record found. | R14 |
| GOVERN 2.1 | Roles and lines of communication | **Partial** | design | [CLAUDE.md](/CLAUDE.md)<br>[HITL_AUDIT_PRS_353_365_2026_09_27.md](/docs/readiness/HITL_AUDIT_PRS_353_365_2026_09_27.md) | Roles are written down and one sample was checked, but one person holds every accountable role. | R01 |
| GOVERN 2.2 | AI risk training | **Gap** | none | None found | No training record found. | Not in 24h |
| GOVERN 2.3 | Leadership owns AI risk decisions | **Met** | repository | [CLAUDE.md](/CLAUDE.md)<br>[DECISION_OUTCOME_LEDGER.md](/docs/readiness/DECISION_OUTCOME_LEDGER.md)<br>[HITL_AUDIT_PRS_353_365_2026_09_27.md](/docs/readiness/HITL_AUDIT_PRS_353_365_2026_09_27.md) | The founder is named as decision authority; dated decisions and a sampled audit of them exist. Limit: this is a single person. |  |
| GOVERN 3.1 | Diverse team informs decisions | **Gap** | none | None found | Solo build. No evidence of a varied team in risk decisions. | Not in 24h |
| GOVERN 3.2 | Human and AI roles defined | **Partial** | CI | [AGENTIC_INFRASTRUCTURE_PHASE1_POLICY_2026_07_30.md](/docs/readiness/AGENTIC_INFRASTRUCTURE_PHASE1_POLICY_2026_07_30.md)<br>[REVOKED_AGENT_APPROVALS_CLOSEOUT_2026_11_25.md](/docs/readiness/REVOKED_AGENT_APPROVALS_CLOSEOUT_2026_11_25.md)<br>[AGENTIC_MCP3_1_LIVE_VALIDATION_EVIDENCE_2026_08_14.md](/docs/readiness/AGENTIC_MCP3_1_LIVE_VALIDATION_EVIDENCE_2026_08_14.md) | Approval rules are built and tested; the live walkthrough was still pending in the last record. | R09 |
| GOVERN 4.1 | Critical, safety-first practice | **Partial** | repository | [16_RED_TEAM.md](/docs/audit/16_RED_TEAM.md)<br>[14_CLAIMS_REGISTER.md](/docs/audit/14_CLAIMS_REGISTER.md) | A self red-team and a claims check were done once, in August. | R07 |
| GOVERN 4.2 | Risks and impacts documented and shared | **Partial** | repository | [AGENTIC_RISK_REGISTER_2026_07_30.md](/docs/readiness/AGENTIC_RISK_REGISTER_2026_07_30.md)<br>[16_RED_TEAM.md](/docs/audit/16_RED_TEAM.md) | Risks are recorded; impacts on people are not assessed. | R04 |
| GOVERN 4.3 | Testing, incident finding and sharing | **Met** | CI | [RAG_RETRIEVAL_GATE_CLOSEOUT_2026_11_24.md](/docs/readiness/RAG_RETRIEVAL_GATE_CLOSEOUT_2026_11_24.md)<br>[RAG_RETRIEVAL_QUALITY_CLOSEOUT_2026_11_25.md](/docs/readiness/RAG_RETRIEVAL_QUALITY_CLOSEOUT_2026_11_25.md)<br>[KNOWLEDGE_HUB_UPLOAD_PERSISTENCE_INCIDENT_CLOSEOUT_2026_07_26.md](/docs/readiness/KNOWLEDGE_HUB_UPLOAD_PERSISTENCE_INCIDENT_CLOSEOUT_2026_07_26.md)<br>[LOCKFILE_DEPLOY_PIPELINE_INCIDENT_CLOSEOUT_2026_08_06.md](/docs/readiness/LOCKFILE_DEPLOY_PIPELINE_INCIDENT_CLOSEOUT_2026_08_06.md)<br>[T5](#third-party-and-platform-records), [T13](#third-party-and-platform-records) | Retrieval tests run in CI, and incidents have public write-ups with cause and fix. |  |
| GOVERN 5.1 | Outside feedback collected | **Partial** | repository | [EKORA_FEEDBACK_AND_A78_A29_CLOSEOUT_2026_08_08.md](/docs/readiness/EKORA_FEEDBACK_AND_A78_A29_CLOSEOUT_2026_08_08.md) | Pilot feedback was logged and turned into actions, but did not ask about AI harm. | R08 |
| GOVERN 5.2 | Feedback fed into design | **Partial** | repository | [EKORA_FEEDBACK_AND_A78_A29_CLOSEOUT_2026_08_08.md](/docs/readiness/EKORA_FEEDBACK_AND_A78_A29_CLOSEOUT_2026_08_08.md)<br>[KNOWLEDGE_HUB_UPLOAD_PERSISTENCE_INCIDENT_CLOSEOUT_2026_07_26.md](/docs/readiness/KNOWLEDGE_HUB_UPLOAD_PERSISTENCE_INCIDENT_CLOSEOUT_2026_07_26.md) | Worked examples exist; there is no regular process. | R08 |
| GOVERN 6.1 | Third-party AI risk policy | **Partial** | design | [AI_ROUTING_AND_PRICING_TIER_POLICY.md](/docs/AI_ROUTING_AND_PRICING_TIER_POLICY.md)<br>[DEPENDENCY_POLICY.md](/docs/readiness/DEPENDENCY_POLICY.md) | Provider and dependency rules exist; no supplier risk or IP policy. | R05 |
| GOVERN 6.2 | Plans for third-party AI failure | **Partial** | local | [MODEL_ROUTING.md](/docs/MODEL_ROUTING.md)<br>[OPENAI_ADAPTER_AND_SPEND_GUARD_CLOSEOUT_2026_07_31.md](/docs/readiness/OPENAI_ADAPTER_AND_SPEND_GUARD_CLOSEOUT_2026_07_31.md) | Fallback chains and a fail-closed spend guard exist; no failure exercise was found. | R09 |
| MAP 1.1 | Purpose, users and context | **Met** | design | [MODEL_CARD.md](/workers/nlp-classifier/MODEL_CARD.md)<br>[MODEL_ROUTING.md](/docs/MODEL_ROUTING.md)<br>[AI_USE_CASE_REGISTER.csv](AI_USE_CASE_REGISTER.csv) | Purpose, users, people affected and data are recorded for all 9 uses, and the founder confirmed them on 2026-12-24. The EU AI Act view is initial, not legal advice. | R02 |
| MAP 1.2 | Varied expertise in context setting | **Gap** | none | None found | No evidence found. | Not in 24h |
| MAP 1.3 | Mission and AI goals | **Partial** | design | [AI_ROUTING_AND_PRICING_TIER_POLICY.md](/docs/AI_ROUTING_AND_PRICING_TIER_POLICY.md) | Product goals are stated; goals for responsible AI are not. | R01 |
| MAP 1.4 | Business value defined | **Partial** | design | [AI_ROUTING_AND_PRICING_TIER_POLICY.md](/docs/AI_ROUTING_AND_PRICING_TIER_POLICY.md) | Tiers and positioning are defined, not value per AI use. | R02 |
| MAP 1.5 | Risk tolerance set | **Partial** | design | [RISK_CRITERIA.md](RISK_CRITERIA.md) | The founder approved the scales, scoring rules and a response for each score band on 2026-12-24, and used them to decide all 20 risks. The High risks have target dates. Partial, because no High risk treatment has been completed. | R03 |
| MAP 1.6 | Requirements drawn from users | **Partial** | repository | [EKORA_FEEDBACK_AND_A78_A29_CLOSEOUT_2026_08_08.md](/docs/readiness/EKORA_FEEDBACK_AND_A78_A29_CLOSEOUT_2026_08_08.md) | Pilot feedback became logged requirements; social effects were not considered. | R04 |
| MAP 2.1 | Tasks and methods defined | **Met** | design | [MODEL_CARD.md](/workers/nlp-classifier/MODEL_CARD.md)<br>[MODEL_ROUTING.md](/docs/MODEL_ROUTING.md)<br>[03_AI_AGENTIC_ARCHITECTURE.md](/docs/audit/03_AI_AGENTIC_ARCHITECTURE.md)<br>[AI_USE_CASE_REGISTER.csv](AI_USE_CASE_REGISTER.csv) | The task, model and method of all 9 uses are listed, and the founder confirmed them on 2026-12-24. | R02 |
| MAP 2.2 | Limits and oversight documented | **Partial** | design | [MODEL_CARD.md](/workers/nlp-classifier/MODEL_CARD.md)<br>[AI_GOVERNANCE.md](/docs/AI_GOVERNANCE.md)<br>[RAG_RETRIEVAL_QUALITY_CLOSEOUT_2026_11_25.md](/docs/readiness/RAG_RETRIEVAL_QUALITY_CLOSEOUT_2026_11_25.md) | Limits are stated for the classifier and retrieval, not for every AI feature. | R15 |
| MAP 2.3 | Sound test design | **Met** | CI | [RAG_RETRIEVAL_GATE_CLOSEOUT_2026_11_24.md](/docs/readiness/RAG_RETRIEVAL_GATE_CLOSEOUT_2026_11_24.md)<br>[RAG_RETRIEVAL_QUALITY_CLOSEOUT_2026_11_25.md](/docs/readiness/RAG_RETRIEVAL_QUALITY_CLOSEOUT_2026_11_25.md)<br>[DATASET_CARD.md](/workers/nlp-classifier/DATASET_CARD.md)<br>[T5](#third-party-and-platform-records), [T13](#third-party-and-platform-records) | Held-out and hash-pinned question sets; poor results were published and not tuned away. |  |
| MAP 3.1 | Benefits examined | **Partial** | design | [AI_ROUTING_AND_PRICING_TIER_POLICY.md](/docs/AI_ROUTING_AND_PRICING_TIER_POLICY.md) | Claimed, not measured per use. | R04 |
| MAP 3.2 | Cost of errors examined | **Partial** | design | [MODEL_CARD.md](/workers/nlp-classifier/MODEL_CARD.md) | Covered for the classifier only. | R04 |
| MAP 3.3 | Scope of use limited | **Partial** | design | [MODEL_CARD.md](/workers/nlp-classifier/MODEL_CARD.md)<br>[BETA_DISCLAIMER.md](/docs/BETA_DISCLAIMER.md) | The classifier has a stated scope; the product has a beta notice only. | R02 |
| MAP 3.4 | Operator skill checked | **Gap** | none | None found | No evidence found. | Not in 24h |
| MAP 3.5 | Human oversight process defined | **Partial** | CI | [route.ts](/src/app/api/rag/review/route.ts)<br>[AI_GOVERNANCE.md](/docs/AI_GOVERNANCE.md)<br>[REVOKED_AGENT_APPROVALS_CLOSEOUT_2026_11_25.md](/docs/readiness/REVOKED_AGENT_APPROVALS_CLOSEOUT_2026_11_25.md) | Review route is reachable and tested; no record of regular live use was found. | R09 |
| MAP 4.1 | Third-party legal risk mapped | **Partial** | design | [DEPENDENCY_POLICY.md](/docs/readiness/DEPENDENCY_POLICY.md)<br>[SOC2_GDPR_EU_AI_ACT_COMPLIANCE_ROADMAP_2026_09_06.md](/docs/readiness/SOC2_GDPR_EU_AI_ACT_COMPLIANCE_ROADMAP_2026_09_06.md) | Dependency rules exist; model terms and IP are not mapped. | R05 |
| MAP 4.2 | Controls on third-party parts | **Partial** | CI | [DEPENDENCY_POLICY.md](/docs/readiness/DEPENDENCY_POLICY.md)<br>[OPENAI_ADAPTER_AND_SPEND_GUARD_CLOSEOUT_2026_07_31.md](/docs/readiness/OPENAI_ADAPTER_AND_SPEND_GUARD_CLOSEOUT_2026_07_31.md)<br>[security.yml](/.github/workflows/security.yml)<br>[T2](#third-party-and-platform-records)<br>[AI_SUPPLIER_CONTROLS.md](AI_SUPPLIER_CONTROLS.md) | Existing controls are now mapped to six AI suppliers. Supplier account settings are not checked, and spending limits do not cover every supplier. | R05 |
| MAP 5.1 | Likelihood and size of impact | **Partial** | design | [AGENTIC_RISK_REGISTER_2026_07_30.md](/docs/readiness/AGENTIC_RISK_REGISTER_2026_07_30.md)<br>[AI_USE_IMPACT.md](AI_USE_IMPACT.md) | Impact on people is scored for all 9 uses, and the founder approved the scores on 2026-12-24. The detailed assessment for the highest-risk use is unsigned. | R03 |
| MAP 5.2 | Regular contact with those affected | **Partial** | repository | [EKORA_FEEDBACK_AND_A78_A29_CLOSEOUT_2026_08_08.md](/docs/readiness/EKORA_FEEDBACK_AND_A78_A29_CLOSEOUT_2026_08_08.md) | Pilot contact happened; it was not regular or about impact. | Not in 24h |
| MEASURE 1.1 | Metrics chosen for main risks | **Partial** | CI | [RAG_RETRIEVAL_GATE_CLOSEOUT_2026_11_24.md](/docs/readiness/RAG_RETRIEVAL_GATE_CLOSEOUT_2026_11_24.md)<br>[RAG_RETRIEVAL_QUALITY_CLOSEOUT_2026_11_25.md](/docs/readiness/RAG_RETRIEVAL_QUALITY_CLOSEOUT_2026_11_25.md)<br>[T5](#third-party-and-platform-records)<br>[AI_MEASURES.md](AI_MEASURES.md) | The founder approved measures and targets on 2026-12-24. Several measures have no reading, and one result is below its target. | R10 |
| MEASURE 1.2 | Metrics and controls reassessed | **Met** | CI | [RAG_RETRIEVAL_GATE_CLOSEOUT_2026_11_24.md](/docs/readiness/RAG_RETRIEVAL_GATE_CLOSEOUT_2026_11_24.md)<br>[RAG_RETRIEVAL_QUALITY_CLOSEOUT_2026_11_25.md](/docs/readiness/RAG_RETRIEVAL_QUALITY_CLOSEOUT_2026_11_25.md)<br>[T13](#third-party-and-platform-records) | The earlier gate was found unable to fail, was replaced on 24 November, and minimums were raised the next day. |  |
| MEASURE 1.3 | Independent assessors involved | **Gap** | none | [T3](#third-party-and-platform-records) | Automated scanners are not independent assessors. No outside reviewer was found. | R16 |
| MEASURE 2.1 | Test sets, metrics and tools recorded | **Met** | CI | [RAG_RETRIEVAL_GATE_CLOSEOUT_2026_11_24.md](/docs/readiness/RAG_RETRIEVAL_GATE_CLOSEOUT_2026_11_24.md)<br>[RAG_RETRIEVAL_QUALITY_CLOSEOUT_2026_11_25.md](/docs/readiness/RAG_RETRIEVAL_QUALITY_CLOSEOUT_2026_11_25.md)<br>[DATASET_CARD.md](/workers/nlp-classifier/DATASET_CARD.md)<br>[T5](#third-party-and-platform-records), [T13](#third-party-and-platform-records) | Questions, corpus, thresholds and raw results are committed. |  |
| MEASURE 2.2 | Protection of people in evaluations | **Gap** | none | None found | No consent or protection record was found for survey participants. | R08 |
| MEASURE 2.3 | Performance in realistic conditions | **Partial** | CI | [RAG_RETRIEVAL_QUALITY_CLOSEOUT_2026_11_25.md](/docs/readiness/RAG_RETRIEVAL_QUALITY_CLOSEOUT_2026_11_25.md)<br>[STACK_TWO_ORG_E2E_CLOSEOUT_2026_11_24.md](/docs/readiness/STACK_TWO_ORG_E2E_CLOSEOUT_2026_11_24.md)<br>[T7](#third-party-and-platform-records) | Synthetic data; the newer retrieval had database checks only on staging. | Not in 24h |
| MEASURE 2.4 | Behaviour monitored in production | **Partial** | production | [SENTRY_SETUP_2026_08_20.md](/docs/readiness/SENTRY_SETUP_2026_08_20.md)<br>[FARO_OBSERVABILITY_CLOSEOUT_2026_11_26.md](/docs/readiness/FARO_OBSERVABILITY_CLOSEOUT_2026_11_26.md) | Error tracking is wired. AI output quality is not monitored. | R10 |
| MEASURE 2.5 | Validity and reliability shown | **Partial** | CI | [RAG_RETRIEVAL_QUALITY_CLOSEOUT_2026_11_25.md](/docs/readiness/RAG_RETRIEVAL_QUALITY_CLOSEOUT_2026_11_25.md)<br>[results.md](/workers/nlp-classifier/reports/results.md)<br>[T5](#third-party-and-platform-records)<br>[AI_MEASURES.md](AI_MEASURES.md) | The founder approved the published limits on 2026-12-24. The classifier that missed its targets is not deployed and has not been retested. | R12 |
| MEASURE 2.6 | Safety evaluated | **Partial** | CI | [RAG_RETRIEVAL_QUALITY_CLOSEOUT_2026_11_25.md](/docs/readiness/RAG_RETRIEVAL_QUALITY_CLOSEOUT_2026_11_25.md)<br>[T5](#third-party-and-platform-records) | Abstention is measured and often weak on unanswerable questions; no wider safety tests. | R11 |
| MEASURE 2.7 | Security and resilience evaluated | **Partial** | production | [TWO_TENANT_ISOLATION_HARNESS_EXECUTION_2026_08_12.md](/docs/readiness/TWO_TENANT_ISOLATION_HARNESS_EXECUTION_2026_08_12.md)<br>[16_RED_TEAM.md](/docs/audit/16_RED_TEAM.md)<br>[SECURITY.md](/SECURITY.md)<br>[T2](#third-party-and-platform-records), [T3](#third-party-and-platform-records), [T6](#third-party-and-platform-records)<br>[sourceText.ts](/src/services/ai/sourceText.ts) | A live two-tenant test passed on 12 August. Tests now show that document text is kept apart from instructions (#733). No live-model test or outside penetration test was found. | R11 |
| MEASURE 2.8 | Transparency risks examined | **Met** | repository | [14_CLAIMS_REGISTER.md](/docs/audit/14_CLAIMS_REGISTER.md)<br>[UNSUPPORTED_OR_PARTIAL_CLAIMS.md](/docs/UNSUPPORTED_OR_PARTIAL_CLAIMS.md)<br>[SECURITY_WORDING_RECHECK_2026_12_24.md](SECURITY_WORDING_RECHECK_2026_12_24.md) | Claims were examined, corrected and rechecked against the code, including every product screen. Records are dated. | R06 |
| MEASURE 2.9 | Outputs explained | **Partial** | CI | [MODEL_CARD.md](/workers/nlp-classifier/MODEL_CARD.md)<br>[route.ts](/src/app/api/rag/review/route.ts)<br>[RAG_RETRIEVAL_QUALITY_CLOSEOUT_2026_11_25.md](/docs/readiness/RAG_RETRIEVAL_QUALITY_CLOSEOUT_2026_11_25.md)<br>[SYSTEM_CARD_KNOWLEDGE_ANSWERS.md](SYSTEM_CARD_KNOWLEDGE_ANSWERS.md) | An approved system card explains answers, confidence and limits for one use. A link beside each answer was merged in #735. It is not deployed yet. | R15 |
| MEASURE 2.10 | Privacy risk examined | **Partial** | CI | [PRIVACY_DATA_MAP.md](/docs/PRIVACY_DATA_MAP.md)<br>[privacyEngine.ts](/src/privacy/privacyEngine.ts)<br>[route.ts](/src/app/api/account/deletion-request/route.ts) | Requests are recorded and planned; carrying them out is manual. | R04 |
| MEASURE 2.11 | Fairness and bias evaluated | **Partial** | CI | [results.md](/workers/nlp-classifier/reports/results.md)<br>[MODEL_CARD.md](/workers/nlp-classifier/MODEL_CARD.md) | Results by language show weaker recall for Assamese (0.750) and Bengali (0.833) than English (1.000). Synthetic data, not a full bias test. | R12 |
| MEASURE 2.12 | Environmental impact assessed | **Partial** | design | [IMPACT_ASSESSMENT_KNOWLEDGE_ANSWERS.md](IMPACT_ASSESSMENT_KNOWLEDGE_ANSWERS.md) | Sources of energy use and existing limits are described for one use. Nothing has been measured. | R04 |
| MEASURE 2.13 | Test methods themselves tested | **Met** | CI | [RAG_RETRIEVAL_QUALITY_CLOSEOUT_2026_11_25.md](/docs/readiness/RAG_RETRIEVAL_QUALITY_CLOSEOUT_2026_11_25.md)<br>[T13](#third-party-and-platform-records) | Deliberate breakages: 16 of 16 were caught. |  |
| MEASURE 3.1 | Existing and new risks tracked | **Partial** | design | [AGENTIC_RISK_REGISTER_2026_07_30.md](/docs/readiness/AGENTIC_RISK_REGISTER_2026_07_30.md)<br>[RISK_REGISTER.csv](RISK_REGISTER.csv) | The July register was re-scored on 2026-12-24. Seven risks were added and 12 High risks have a decision. A regular review is not shown. | R03 |
| MEASURE 3.2 | Hard-to-measure risks tracked | **Partial** | design | [RISK_CRITERIA.md](RISK_CRITERIA.md)<br>[RISK_REGISTER.csv](RISK_REGISTER.csv) | One hard-to-measure risk has a proposed proxy measure. No reading has been taken. | R03 |
| MEASURE 3.3 | Users can report and appeal | **Partial** | CI | [route.ts](/src/app/api/agents/feedback/route.ts)<br>[route.ts](/src/app/api/rag/review/route.ts) | Feedback and review routes exist; no appeal process and no record of use was found. | R08 |
| MEASURE 4.1 | Measurement tied to context with experts | **Gap** | none | None found | No expert input found. | Not in 24h |
| MEASURE 4.2 | Results checked by domain experts | **Gap** | none | [MODEL_CARD.md](/workers/nlp-classifier/MODEL_CARD.md) | The model card says native-speaker review is still awaited. | Not in 24h |
| MEASURE 4.3 | Improvement or decline measured | **Met** | CI | [RAG_RETRIEVAL_QUALITY_CLOSEOUT_2026_11_25.md](/docs/readiness/RAG_RETRIEVAL_QUALITY_CLOSEOUT_2026_11_25.md)<br>[T13](#third-party-and-platform-records) | Before and after figures are recorded for each change, including the ones that made results worse. |  |
| MANAGE 1.1 | Decision to proceed or stop | **Met** | CI | [RAG_RETRIEVAL_QUALITY_CLOSEOUT_2026_11_25.md](/docs/readiness/RAG_RETRIEVAL_QUALITY_CLOSEOUT_2026_11_25.md)<br>[MODEL_CARD.md](/workers/nlp-classifier/MODEL_CARD.md)<br>[AI_USE_CASE_REGISTER.csv](AI_USE_CASE_REGISTER.csv) | The founder recorded a decision for each of the 9 uses on 2026-12-24: 6 limited and 3 stopped. No use was approved without a limit. | R02 |
| MANAGE 1.2 | Treatment ranked by risk | **Met** | design | [AGENTIC_RISK_REGISTER_2026_07_30.md](/docs/readiness/AGENTIC_RISK_REGISTER_2026_07_30.md)<br>[RISK_TREATMENT_PLAN.md](RISK_TREATMENT_PLAN.md) | All 16 risks being treated are scored, ordered and dated: 12 High and 4 Medium. Finishing the treatments is a separate step, and none is finished. | R03 |
| MANAGE 1.3 | Response to high risks planned | **Met** | CI | [AGENTIC_RISK_REGISTER_2026_07_30.md](/docs/readiness/AGENTIC_RISK_REGISTER_2026_07_30.md)<br>[REVOKED_AGENT_APPROVALS_CLOSEOUT_2026_11_25.md](/docs/readiness/REVOKED_AGENT_APPROVALS_CLOSEOUT_2026_11_25.md)<br>[RISK_TREATMENT_PLAN.md](RISK_TREATMENT_PLAN.md)<br>[RISK_REGISTER.csv](RISK_REGISTER.csv) | Each of the 12 High risks has a response, an action, a person, a finish test and a target date the founder approved on 2026-12-24. Finishing the treatments is a separate step, and none is finished. | R03 |
| MANAGE 1.4 | Remaining risk documented | **Partial** | repository | [ACCESS_AND_AUDIT_INTEGRITY_CLOSEOUT_2026_11_06.md](/docs/readiness/ACCESS_AND_AUDIT_INTEGRITY_CLOSEOUT_2026_11_06.md)<br>[REVOKED_AGENT_APPROVALS_CLOSEOUT_2026_11_25.md](/docs/readiness/REVOKED_AGENT_APPROVALS_CLOSEOUT_2026_11_25.md)<br>[AI_USE_IMPACT.md](AI_USE_IMPACT.md) | Scores and main risks are listed for all 9 uses. Partial, because three uses have a score but no decision to accept or treat the remaining risk. | R04 |
| MANAGE 2.1 | Resources and non-AI options considered | **Partial** | design | [MODEL_ROUTING.md](/docs/MODEL_ROUTING.md) | A rules-based fallback exists; alternatives are not assessed. | R04 |
| MANAGE 2.2 | Value of live systems sustained | **Partial** | production | [LOCKFILE_DEPLOY_PIPELINE_INCIDENT_CLOSEOUT_2026_08_06.md](/docs/readiness/LOCKFILE_DEPLOY_PIPELINE_INCIDENT_CLOSEOUT_2026_08_06.md)<br>[SENTRY_SETUP_2026_08_20.md](/docs/readiness/SENTRY_SETUP_2026_08_20.md)<br>[T8](#third-party-and-platform-records) | Maintained until recently; the latest production deploy run failed. | Not in 24h |
| MANAGE 2.3 | Response to unknown risks | **Partial** | production | [INCIDENT_RESPONSE.md](/docs/INCIDENT_RESPONSE.md)<br>[KNOWLEDGE_HUB_UPLOAD_PERSISTENCE_INCIDENT_CLOSEOUT_2026_07_26.md](/docs/readiness/KNOWLEDGE_HUB_UPLOAD_PERSISTENCE_INCIDENT_CLOSEOUT_2026_07_26.md) | Incidents were handled; the procedure is brief and untested. | R07 |
| MANAGE 2.4 | Ability to switch AI off | **Partial** | CI | [REVOKED_AGENT_APPROVALS_CLOSEOUT_2026_11_25.md](/docs/readiness/REVOKED_AGENT_APPROVALS_CLOSEOUT_2026_11_25.md)<br>[AGENTIC_INFRASTRUCTURE_PHASE1_POLICY_2026_07_30.md](/docs/readiness/AGENTIC_INFRASTRUCTURE_PHASE1_POLICY_2026_07_30.md) | Agent keys can be revoked and this is tested. No single off switch was found. | R09 |
| MANAGE 3.1 | Third-party AI monitored | **Partial** | local | [OPENAI_ADAPTER_AND_SPEND_GUARD_CLOSEOUT_2026_07_31.md](/docs/readiness/OPENAI_ADAPTER_AND_SPEND_GUARD_CLOSEOUT_2026_07_31.md)<br>[MODEL_ROUTING.md](/docs/MODEL_ROUTING.md) | Spend is tracked; supplier risk is not reviewed. | R05 |
| MANAGE 3.2 | Pre-trained models monitored | **Partial** | CI | [MODEL_CARD.md](/workers/nlp-classifier/MODEL_CARD.md)<br>[DEPENDENCY_POLICY.md](/docs/readiness/DEPENDENCY_POLICY.md) | The classifier's base model is pinned; hosted models are not reviewed for change. | R05 |
| MANAGE 4.1 | Post-deployment monitoring plan | **Partial** | production | [SENTRY_SETUP_2026_08_20.md](/docs/readiness/SENTRY_SETUP_2026_08_20.md)<br>[FARO_OBSERVABILITY_CLOSEOUT_2026_11_26.md](/docs/readiness/FARO_OBSERVABILITY_CLOSEOUT_2026_11_26.md) | Tools exist; no written plan covers feedback, override, incidents and retirement. | R10 |
| MANAGE 4.2 | Continual improvement | **Partial** | CI | [RAG_RETRIEVAL_QUALITY_CLOSEOUT_2026_11_25.md](/docs/readiness/RAG_RETRIEVAL_QUALITY_CLOSEOUT_2026_11_25.md)<br>[GAP_CLOSURE_CLOSEOUT_2026_12_16.md](/docs/readiness/GAP_CLOSURE_CLOSEOUT_2026_12_16.md) | Measured improvements were merged, but the newer retrieval is recorded as off in production. | R07 |
| MANAGE 4.3 | Incidents tracked and communicated | **Partial** | repository | [KNOWLEDGE_HUB_UPLOAD_PERSISTENCE_INCIDENT_CLOSEOUT_2026_07_26.md](/docs/readiness/KNOWLEDGE_HUB_UPLOAD_PERSISTENCE_INCIDENT_CLOSEOUT_2026_07_26.md)<br>[LOCKFILE_DEPLOY_PIPELINE_INCIDENT_CLOSEOUT_2026_08_06.md](/docs/readiness/LOCKFILE_DEPLOY_PIPELINE_INCIDENT_CLOSEOUT_2026_08_06.md)<br>[INCIDENT_RESPONSE.md](/docs/INCIDENT_RESPONSE.md)<br>[INCIDENT_NOTICE.md](INCIDENT_NOTICE.md) | Incidents are tracked and fixed. The notice plan was approved on 2026-12-24, with no named contact and no record of use. | R07 |

## ISO/IEC 42001 clauses

| Ref | Topic | Status | Proven in | Evidence | Basis and gap | Roadmap |
|---|---|---|---|---|---|---|
| Clause 4 | Context and scope of the AI management system | **Gap** | none | None found | No scope or interested-party statement found. | R13 |
| Clause 5 | Leadership, policy and roles | **Partial** | design | [CLAUDE.md](/CLAUDE.md)<br>[AI_GOVERNANCE.md](/docs/AI_GOVERNANCE.md) | Authority is clear; there is no approved AI policy. | R01 |
| Clause 6 | Planning: risk, impact and objectives | **Partial** | design | [AGENTIC_RISK_REGISTER_2026_07_30.md](/docs/readiness/AGENTIC_RISK_REGISTER_2026_07_30.md)<br>[SOC2_GDPR_EU_AI_ACT_COMPLIANCE_ROADMAP_2026_09_06.md](/docs/readiness/SOC2_GDPR_EU_AI_ACT_COMPLIANCE_ROADMAP_2026_09_06.md) | No impact assessment, objectives or statement of applicability. | R13 |
| Clause 7 | Resources, skills, awareness, documents | **Partial** | repository | [CLAUDE.md](/CLAUDE.md)<br>[REPOSITORY_POLICY.md](/docs/REPOSITORY_POLICY.md) | Document discipline is strong; skills and awareness records are missing. | R13 |
| Clause 8 | Operating the planned controls | **Partial** | CI | [RAG_RETRIEVAL_GATE_CLOSEOUT_2026_11_24.md](/docs/readiness/RAG_RETRIEVAL_GATE_CLOSEOUT_2026_11_24.md)<br>[REVOKED_AGENT_APPROVALS_CLOSEOUT_2026_11_25.md](/docs/readiness/REVOKED_AGENT_APPROVALS_CLOSEOUT_2026_11_25.md)<br>[T5](#third-party-and-platform-records) | Controls run for some AI work, not under a management system. | R04 |
| Clause 9 | Monitoring, internal audit, management review | **Partial** | repository | [05_ENTERPRISE_READINESS.md](/docs/audit/05_ENTERPRISE_READINESS.md)<br>[14_CLAIMS_REGISTER.md](/docs/audit/14_CLAIMS_REGISTER.md)<br>[GAP_CLOSURE_CLOSEOUT_2026_12_16.md](/docs/readiness/GAP_CLOSURE_CLOSEOUT_2026_12_16.md) | Self-audits exist; no management review and no independence. | R16 |
| Clause 10 | Corrective action and improvement | **Partial** | repository | [KNOWLEDGE_HUB_UPLOAD_PERSISTENCE_INCIDENT_CLOSEOUT_2026_07_26.md](/docs/readiness/KNOWLEDGE_HUB_UPLOAD_PERSISTENCE_INCIDENT_CLOSEOUT_2026_07_26.md)<br>[LOCKFILE_DEPLOY_PIPELINE_INCIDENT_CLOSEOUT_2026_08_06.md](/docs/readiness/LOCKFILE_DEPLOY_PIPELINE_INCIDENT_CLOSEOUT_2026_08_06.md)<br>[GAP_CLOSURE_CLOSEOUT_2026_12_16.md](/docs/readiness/GAP_CLOSURE_CLOSEOUT_2026_12_16.md)<br>[CORRECTIVE_ACTIONS.md](CORRECTIVE_ACTIONS.md) | Four AI-related corrective actions are linked to their cause, fix and check. The log is new and has not been through a review cycle. | R16 |

## ISO/IEC 42001 Annex A

| Ref | Topic | Status | Proven in | Evidence | Basis and gap | Roadmap |
|---|---|---|---|---|---|---|
| A.2.2 | AI policy | **Partial** | design | [AI_GOVERNANCE.md](/docs/AI_GOVERNANCE.md)<br>[AI_ROUTING_AND_PRICING_TIER_POLICY.md](/docs/AI_ROUTING_AND_PRICING_TIER_POLICY.md) | Guidance exists; no approved policy. | R01 |
| A.2.3 | Fit with other policies | **Gap** | none | None found | No mapping between policies found. | R01 |
| A.2.4 | Policy review | **Gap** | none | None found | No review record found. | R01 |
| A.3.2 | AI roles and responsibilities | **Partial** | design | [CLAUDE.md](/CLAUDE.md) | Defined, but all held by one person. | R01 |
| A.3.3 | Reporting concerns | **Partial** | design | [SECURITY.md](/SECURITY.md) | Covers security reports only and names no contact. | R08 |
| A.4.2 | AI resources documented | **Met** | design | [03_AI_AGENTIC_ARCHITECTURE.md](/docs/audit/03_AI_AGENTIC_ARCHITECTURE.md)<br>[MODEL_ROUTING.md](/docs/MODEL_ROUTING.md)<br>[AI_RESOURCE_INVENTORY.md](AI_RESOURCE_INVENTORY.md) | Models, data, tools, computing and people are listed for all 9 AI uses. The founder confirmed the hosting list on 2026-12-24. | R02 |
| A.4.3 | Data resources documented | **Partial** | design | [DATASET_CARD.md](/workers/nlp-classifier/DATASET_CARD.md)<br>[PRIVACY_DATA_MAP.md](/docs/PRIVACY_DATA_MAP.md) | Good for the classifier; high level for the product. | R02 |
| A.4.4 | Tools documented | **Met** | design | [DEPENDENCY_POLICY.md](/docs/readiness/DEPENDENCY_POLICY.md)<br>[LANGSMITH_TRACING_CLOSEOUT_2026_11_25.md](/docs/readiness/LANGSMITH_TRACING_CLOSEOUT_2026_11_25.md)<br>[AI_RESOURCE_INVENTORY.md](AI_RESOURCE_INVENTORY.md) | One inventory lists the AI tools, their versions from the lock files, their purpose and where each is set. The test and scan tools run on pull requests. | R05 |
| A.4.5 | Computing resources documented | **Met** | design | [CLAUDE.md](/CLAUDE.md)<br>[AI_RESOURCE_INVENTORY.md](AI_RESOURCE_INVENTORY.md)<br>[render.yaml](/render.yaml) | One inventory lists the hosting and its settings, read from configuration files. The founder confirmed the list on 2026-12-24. Accounts, plans and bills were not opened. | R05 |
| A.4.6 | Human resources and skills documented | **Gap** | none | None found | No evidence found. | R13 |
| A.5.2 | Impact assessment process | **Partial** | design | [IMPACT_ASSESSMENT_KNOWLEDGE_ANSWERS.md](IMPACT_ASSESSMENT_KNOWLEDGE_ANSWERS.md) | One draft shows the method and says when to repeat it. There is no approved process for all AI uses. | R04 |
| A.5.3 | Impact assessments kept | **Partial** | design | [IMPACT_ASSESSMENT_KNOWLEDGE_ANSWERS.md](IMPACT_ASSESSMENT_KNOWLEDGE_ANSWERS.md) | One draft is kept under version control. It is unsigned, and it covers one of 9 uses. | R04 |
| A.5.4 | Impact on individuals and groups | **Partial** | design | [IMPACT_ASSESSMENT_KNOWLEDGE_ANSWERS.md](IMPACT_ASSESSMENT_KNOWLEDGE_ANSWERS.md) | Benefits and harms by group are drafted for one use. No affected person has been consulted. | R04 |
| A.5.5 | Impact on society | **Partial** | design | [IMPACT_ASSESSMENT_KNOWLEDGE_ANSWERS.md](IMPACT_ASSESSMENT_KNOWLEDGE_ANSWERS.md) | Effects on society are drafted briefly for one use, without outside input. | R04 |
| A.6.1.2 | Responsible development objectives | **Partial** | design | [AI_GOVERNANCE.md](/docs/AI_GOVERNANCE.md) | Goals are listed without measures or owners. | R01 |
| A.6.1.3 | Responsible design and development process | **Met** | CI | [CLAUDE.md](/CLAUDE.md)<br>[TEST_GOVERNANCE.md](/docs/readiness/TEST_GOVERNANCE.md)<br>[RAG_RETRIEVAL_QUALITY_CLOSEOUT_2026_11_25.md](/docs/readiness/RAG_RETRIEVAL_QUALITY_CLOSEOUT_2026_11_25.md)<br>[GAP_CLOSURE_CLOSEOUT_2026_12_16.md](/docs/readiness/GAP_CLOSURE_CLOSEOUT_2026_12_16.md)<br>[T1](#third-party-and-platform-records), [T9](#third-party-and-platform-records) | Plan, test, review of evidence and closeout are defined, and recent work shows them being followed. Limit: no second person approves. |  |
| A.6.2.2 | AI requirements and specification | **Partial** | repository | [RAG_RETRIEVAL_GATE_CLOSEOUT_2026_11_24.md](/docs/readiness/RAG_RETRIEVAL_GATE_CLOSEOUT_2026_11_24.md)<br>[RAG_RETRIEVAL_QUALITY_CLOSEOUT_2026_11_25.md](/docs/readiness/RAG_RETRIEVAL_QUALITY_CLOSEOUT_2026_11_25.md) | Acceptance criteria exist for retrieval; not for every AI feature. | R02 |
| A.6.2.3 | AI design documented | **Partial** | design | [03_AI_AGENTIC_ARCHITECTURE.md](/docs/audit/03_AI_AGENTIC_ARCHITECTURE.md)<br>[MODEL_ROUTING.md](/docs/MODEL_ROUTING.md) | Detailed, but dated August. | R15 |
| A.6.2.4 | Verification and validation | **Partial** | CI | [RAG_RETRIEVAL_GATE_CLOSEOUT_2026_11_24.md](/docs/readiness/RAG_RETRIEVAL_GATE_CLOSEOUT_2026_11_24.md)<br>[RAG_RETRIEVAL_QUALITY_CLOSEOUT_2026_11_25.md](/docs/readiness/RAG_RETRIEVAL_QUALITY_CLOSEOUT_2026_11_25.md)<br>[results.md](/workers/nlp-classifier/reports/results.md)<br>[T5](#third-party-and-platform-records)<br>[answerSupport.ts](/src/services/rag/answerSupport.ts) | Retrieval is tested, and figures in generated answers are now checked against their sources (#734). Other kinds of wrong claim are not, and no live model was tested. | R10 |
| A.6.2.5 | AI deployment | **Partial** | production | [PRODUCTION_DEPLOY_EXCEPTION_POLICY.md](/docs/readiness/PRODUCTION_DEPLOY_EXCEPTION_POLICY.md)<br>[CLAUDE.md](/CLAUDE.md)<br>[T8](#third-party-and-platform-records) | A process and exception form exist; the latest production deploy run failed. | Not in 24h |
| A.6.2.6 | AI operation and monitoring | **Partial** | production | [SENTRY_SETUP_2026_08_20.md](/docs/readiness/SENTRY_SETUP_2026_08_20.md)<br>[FARO_OBSERVABILITY_CLOSEOUT_2026_11_26.md](/docs/readiness/FARO_OBSERVABILITY_CLOSEOUT_2026_11_26.md) | Errors are tracked, not AI quality. | R10 |
| A.6.2.7 | Technical documentation | **Partial** | repository | [MODEL_CARD.md](/workers/nlp-classifier/MODEL_CARD.md)<br>[03_AI_AGENTIC_ARCHITECTURE.md](/docs/audit/03_AI_AGENTIC_ARCHITECTURE.md) | One model card; none for the live AI features. | R15 |
| A.6.2.8 | AI event logs | **Partial** | CI | [route.ts](/src/app/api/rag/review/route.ts)<br>[ACCESS_AND_AUDIT_INTEGRITY_CLOSEOUT_2026_11_06.md](/docs/readiness/ACCESS_AND_AUDIT_INTEGRITY_CLOSEOUT_2026_11_06.md) | AI answers and agent calls are logged in code. Live completeness is not shown. | R06 |
| A.7.2 | Data for development | **Partial** | CI | [DATASET_CARD.md](/workers/nlp-classifier/DATASET_CARD.md)<br>[AI_DATA_MANAGEMENT.md](AI_DATA_MANAGEMENT.md) | The founder approved five data rules on 2026-12-24. Lawful basis and retention for lead discovery are undecided. | R12 |
| A.7.3 | Data acquisition | **Partial** | repository | [DATASET_CARD.md](/workers/nlp-classifier/DATASET_CARD.md) | Synthetic source is recorded; product data sources are not. | R02 |
| A.7.4 | Data quality | **Partial** | CI | [DATASET_CARD.md](/workers/nlp-classifier/DATASET_CARD.md)<br>[MODEL_CARD.md](/workers/nlp-classifier/MODEL_CARD.md) | Frozen tests are hash-checked; native-speaker review is awaited. | Not in 24h |
| A.7.5 | Data provenance | **Met** | CI | [DATASET_CARD.md](/workers/nlp-classifier/DATASET_CARD.md)<br>[RAG_RETRIEVAL_QUALITY_CLOSEOUT_2026_11_25.md](/docs/readiness/RAG_RETRIEVAL_QUALITY_CLOSEOUT_2026_11_25.md)<br>[T13](#third-party-and-platform-records) | Source, licence, freeze commit and hash are recorded, and changed test data is refused. |  |
| A.7.6 | Data preparation | **Partial** | CI | [DATASET_CARD.md](/workers/nlp-classifier/DATASET_CARD.md) | Generation is scripted; label checking by others is missing. | Not in 24h |
| A.8.2 | Information for users | **Partial** | production | [page.tsx](/src/app/privacy/page.tsx)<br>[BETA_DISCLAIMER.md](/docs/BETA_DISCLAIMER.md) | A privacy page is published; no clear notice was found beside AI answers. | R15 |
| A.8.3 | Outside reporting of problems | **Partial** | design | [SECURITY.md](/SECURITY.md) | Security only. | R08 |
| A.8.4 | Telling users about incidents | **Partial** | design | [INCIDENT_RESPONSE.md](/docs/INCIDENT_RESPONSE.md)<br>[INCIDENT_NOTICE.md](INCIDENT_NOTICE.md) | An approved plan says who is told and when, with a notice template. No contact is named and it has not been practised. | R07 |
| A.8.5 | Information for other interested parties | **Met** | repository | [SECURITY.md](/SECURITY.md)<br>[UNSUPPORTED_OR_PARTIAL_CLAIMS.md](/docs/UNSUPPORTED_OR_PARTIAL_CLAIMS.md)<br>[SECURITY_WORDING_RECHECK_2026_12_24.md](SECURITY_WORDING_RECHECK_2026_12_24.md) | The public security page and product screens were corrected and rechecked. Unconnected admin actions now say so. | R06 |
| A.9.2 | Responsible use process | **Partial** | CI | [AGENTIC_INFRASTRUCTURE_PHASE1_POLICY_2026_07_30.md](/docs/readiness/AGENTIC_INFRASTRUCTURE_PHASE1_POLICY_2026_07_30.md)<br>[REVOKED_AGENT_APPROVALS_CLOSEOUT_2026_11_25.md](/docs/readiness/REVOKED_AGENT_APPROVALS_CLOSEOUT_2026_11_25.md) | Agent approvals are defined; there are no rules for staff use. | R01 |
| A.9.3 | Responsible use objectives | **Gap** | none | None found | None found. | R01 |
| A.9.4 | Intended use | **Partial** | CI | [AGENTIC_INFRASTRUCTURE_PHASE1_POLICY_2026_07_30.md](/docs/readiness/AGENTIC_INFRASTRUCTURE_PHASE1_POLICY_2026_07_30.md)<br>[MODEL_CARD.md](/workers/nlp-classifier/MODEL_CARD.md)<br>[prompt-classifier.ts](/src/services/ai/prompt-classifier.ts) | Tool limits are enforced in code; intended use is not stated per feature. | R02 |
| A.10.2 | Responsibilities split with others | **Partial** | design | [VENDOR_INVENTORY.csv](VENDOR_INVENTORY.csv) | A draft splits duties for 27 suppliers and services. Contracts and accounts were not checked. | R05 |
| A.10.3 | Suppliers | **Partial** | design | [DEPENDENCY_POLICY.md](/docs/readiness/DEPENDENCY_POLICY.md)<br>[SOC2_GDPR_EU_AI_ACT_COMPLIANCE_ROADMAP_2026_09_06.md](/docs/readiness/SOC2_GDPR_EU_AI_ACT_COMPLIANCE_ROADMAP_2026_09_06.md)<br>[V1](#third-party-and-platform-records), [V2](#third-party-and-platform-records), [V3](#third-party-and-platform-records) | A supplier list is an open action in the September roadmap. | R05 |
| A.10.4 | Customers | **Partial** | repository | [EKORA_FEEDBACK_AND_A78_A29_CLOSEOUT_2026_08_08.md](/docs/readiness/EKORA_FEEDBACK_AND_A78_A29_CLOSEOUT_2026_08_08.md)<br>[BETA_DISCLAIMER.md](/docs/BETA_DISCLAIMER.md) | Feedback is handled; customer duties are not set out. | R15 |

## SOC 2 Security

| Ref | Topic | Status | Proven in | Evidence | Basis and gap | Roadmap |
|---|---|---|---|---|---|---|
| CC1.1 | Integrity and ethical values | **Partial** | repository | [CLAUDE.md](/CLAUDE.md)<br>[14_CLAIMS_REGISTER.md](/docs/audit/14_CLAIMS_REGISTER.md) | Evidence rules are used in practice; there is no signed code for staff. | R01 |
| CC1.2 | Independent board oversight | **Gap** | none | None found | None found. | Not in 24h |
| CC1.3 | Structure and authority | **Partial** | design | [CLAUDE.md](/CLAUDE.md) | Clear, but one person. | Not in 24h |
| CC1.4 | Competence | **Gap** | none | None found | No skills or training record found. | Not in 24h |
| CC1.5 | Accountability | **Partial** | repository | [DECISION_OUTCOME_LEDGER.md](/docs/readiness/DECISION_OUTCOME_LEDGER.md)<br>[HITL_AUDIT_PRS_353_365_2026_09_27.md](/docs/readiness/HITL_AUDIT_PRS_353_365_2026_09_27.md) | Decisions are attributed; no one independent holds the founder to account. | Not in 24h |
| CC2.1 | Reliable information for controls | **Met** | repository | [VERIFICATION_LEDGER.md](/docs/readiness/VERIFICATION_LEDGER.md)<br>[14_CLAIMS_REGISTER.md](/docs/audit/14_CLAIMS_REGISTER.md)<br>[SECURITY_ARCHITECTURE.md](/docs/SECURITY_ARCHITECTURE.md)<br>[SECURITY_WORDING_RECHECK_2026_12_24.md](SECURITY_WORDING_RECHECK_2026_12_24.md) | Security documents and screens were compared with the code, corrected and rechecked, with dated records. | R06 |
| CC2.2 | Internal communication | **Partial** | repository | [CLAUDE.md](/CLAUDE.md)<br>[DECISION_OUTCOME_LEDGER.md](/docs/readiness/DECISION_OUTCOME_LEDGER.md) | Rules and decisions are recorded; there is no team to test it with. | Not in 24h |
| CC2.3 | External communication | **Partial** | production | [SECURITY.md](/SECURITY.md)<br>[page.tsx](/src/app/privacy/page.tsx)<br>[SECURITY_WORDING_RECHECK_2026_12_24.md](SECURITY_WORDING_RECHECK_2026_12_24.md) | The security page is published and now matches the code. Notices to customers are founder-stated, with no record in the repository. | R06 |
| CC3.1 | Clear objectives | **Partial** | design | [SOC2_GDPR_EU_AI_ACT_COMPLIANCE_ROADMAP_2026_09_06.md](/docs/readiness/SOC2_GDPR_EU_AI_ACT_COMPLIANCE_ROADMAP_2026_09_06.md) | Security criteria are named; objectives are not approved. | R03 |
| CC3.2 | Risks identified and analysed | **Met** | design | [AGENTIC_RISK_REGISTER_2026_07_30.md](/docs/readiness/AGENTIC_RISK_REGISTER_2026_07_30.md)<br>[16_RED_TEAM.md](/docs/audit/16_RED_TEAM.md)<br>[RISK_REGISTER.csv](RISK_REGISTER.csv)<br>[RISK_CRITERIA.md](RISK_CRITERIA.md) | 20 risks, including fraud, are scored with approved likelihood and impact scales. The founder has now recorded a decision and an owner for every one. Treatment is tracked under MANAGE 1.3. | R03 |
| CC3.3 | Fraud risk considered | **Partial** | design | [RISK_REGISTER.csv](RISK_REGISTER.csv) | One fraud risk is scored: the same person can request and approve. The founder decided on 2026-12-24 to treat it, but nobody has been found to sample approvals. Other kinds of fraud are not covered. | R03 |
| CC3.4 | Significant change assessed | **Partial** | repository | [DECISION_OUTCOME_LEDGER.md](/docs/readiness/DECISION_OUTCOME_LEDGER.md)<br>[CLAUDE.md](/CLAUDE.md) | Technical changes are recorded; their effect on risk is not rescored. | R03 |
| CC4.1 | Controls checked on an ongoing basis | **Met** | CI | [security.yml](/.github/workflows/security.yml)<br>[05_ENTERPRISE_READINESS.md](/docs/audit/05_ENTERPRISE_READINESS.md)<br>[SONARCLOUD_FINDINGS_REVIEW_2026_12_16.md](/docs/readiness/SONARCLOUD_FINDINGS_REVIEW_2026_12_16.md)<br>[T2](#third-party-and-platform-records), [T3](#third-party-and-platform-records) | Scans ran on 23 December, and a self-audit was made in August. |  |
| CC4.2 | Weaknesses reported and corrected | **Met** | repository | [SONARCLOUD_FINDINGS_REVIEW_2026_12_16.md](/docs/readiness/SONARCLOUD_FINDINGS_REVIEW_2026_12_16.md)<br>[GAP_CLOSURE_CLOSEOUT_2026_12_16.md](/docs/readiness/GAP_CLOSURE_CLOSEOUT_2026_12_16.md)<br>[NEXT_16_3_5_RCE_ALERT_FIX_CLOSEOUT_2026_09_27.md](/docs/readiness/NEXT_16_3_5_RCE_ALERT_FIX_CLOSEOUT_2026_09_27.md)<br>[T3](#third-party-and-platform-records) | Findings have recorded decisions, fixes and tests. Some findings remain open. |  |
| CC5.1 | Controls chosen to reduce risk | **Partial** | repository | [AGENTIC_RISK_REGISTER_2026_07_30.md](/docs/readiness/AGENTIC_RISK_REGISTER_2026_07_30.md)<br>[CLAUDE.md](/CLAUDE.md) | Controls exist without a full risk-to-control map. | R03 |
| CC5.2 | Technology controls | **Met** | CI | [security.yml](/.github/workflows/security.yml)<br>[CLAUDE.md](/CLAUDE.md)<br>[T2](#third-party-and-platform-records), [T10](#third-party-and-platform-records)<br>[ci.yml](/.github/workflows/ci.yml)<br>[blocked run 1](https://github.com/axxess-triaxis/AXXESSTRIAXIS/actions/runs/51423774777)<br>[blocked run 2](https://github.com/axxess-triaxis/AXXESSTRIAXIS/actions/runs/51428938003) | All six required checks block a merge. One of them runs the full test suite, including the tenant isolation tests, and it failed on two real pull requests when tests failed. The last 25 merges all passed it. The separate isolation job is an extra signal that does not block. One automation app is allowed to bypass the rules. | R17 |
| CC5.3 | Policies put into practice | **Partial** | repository | [CLAUDE.md](/CLAUDE.md)<br>[TEST_GOVERNANCE.md](/docs/readiness/TEST_GOVERNANCE.md)<br>[SECURITY_POLICY.md](SECURITY_POLICY.md) | Strong for engineering. The founder approved a short security policy on 2026-12-24. Not all of it is practised yet. | R01 |
| CC6.1 | Logical access | **Partial** | production | [TWO_TENANT_ISOLATION_HARNESS_EXECUTION_2026_08_12.md](/docs/readiness/TWO_TENANT_ISOLATION_HARNESS_EXECUTION_2026_08_12.md)<br>[ACCESS_AND_AUDIT_INTEGRITY_CLOSEOUT_2026_11_06.md](/docs/readiness/ACCESS_AND_AUDIT_INTEGRITY_CLOSEOUT_2026_11_06.md)<br>[API_ROLE_CHECKS_CLOSEOUT_2026_11_06.md](/docs/readiness/API_ROLE_CHECKS_CLOSEOUT_2026_11_06.md)<br>[T4](#third-party-and-platform-records), [T6](#third-party-and-platform-records) | A live isolation test passed on 12 August. The 6 November fixes are founder-stated as applied to production; source artifact needed. | R19 |
| CC6.2 | Adding and removing users | **Partial** | local | [ACCESS_AND_AUDIT_INTEGRITY_CLOSEOUT_2026_11_06.md](/docs/readiness/ACCESS_AND_AUDIT_INTEGRITY_CLOSEOUT_2026_11_06.md) | Built and tested locally. Founder-stated as applied to production; source artifact needed. | R19 |
| CC6.3 | Role-based access | **Partial** | local | [API_ROLE_CHECKS_CLOSEOUT_2026_11_06.md](/docs/readiness/API_ROLE_CHECKS_CLOSEOUT_2026_11_06.md)<br>[ACCESS_AND_AUDIT_INTEGRITY_CLOSEOUT_2026_11_06.md](/docs/readiness/ACCESS_AND_AUDIT_INTEGRITY_CLOSEOUT_2026_11_06.md)<br>[T4](#third-party-and-platform-records) | As above. No periodic access review found. | R19 |
| CC6.4 | Physical access | **Partial** | inherited | [SOC2_GDPR_EU_AI_ACT_COMPLIANCE_ROADMAP_2026_09_06.md](/docs/readiness/SOC2_GDPR_EU_AI_ACT_COMPLIANCE_ROADMAP_2026_09_06.md)<br>[V1](#third-party-and-platform-records), [V2](#third-party-and-platform-records), [V3](#third-party-and-platform-records) | Left to hosting providers, who publish assurance pages. Their reports have not been obtained or reviewed. | R05 |
| CC6.5 | Disposal of data and assets | **Gap** | design | [route.ts](/src/app/api/account/deletion-request/route.ts)<br>[FOUNDER_QUESTIONS.md](/docs/audit/FOUNDER_QUESTIONS.md) | Requests are recorded and planned. No completed disposal record was found. | R14 |
| CC6.6 | Protection from outside threats | **Partial** | production | [SECURITY.md](/SECURITY.md) | Several controls exist. Known gaps are listed in the security page. | R17 |
| CC6.7 | Protection of data in transit | **Partial** | production | [SECURITY.md](/SECURITY.md)<br>[05_ENTERPRISE_READINESS.md](/docs/audit/05_ENTERPRISE_READINESS.md)<br>[V1](#third-party-and-platform-records), [V2](#third-party-and-platform-records) | A dated check on 2026-12-24 covered five public addresses. All have valid certificates and support current encryption. Some settings need tightening; detail withheld. | R17 |
| CC6.8 | Unwanted or malicious software | **Partial** | CI | [security.yml](/.github/workflows/security.yml)<br>[DEPENDENCY_POLICY.md](/docs/readiness/DEPENDENCY_POLICY.md)<br>[T2](#third-party-and-platform-records) | Dependency, code and secret scans run and block. A test package with a critical flaw was refused. Known weaknesses are still open; detail withheld. | R17 |
| CC7.1 | Weaknesses detected | **Met** | CI | [security.yml](/.github/workflows/security.yml)<br>[SONARCLOUD_FINDINGS_REVIEW_2026_12_16.md](/docs/readiness/SONARCLOUD_FINDINGS_REVIEW_2026_12_16.md)<br>[NEXT_16_3_5_RCE_ALERT_FIX_CLOSEOUT_2026_09_27.md](/docs/readiness/NEXT_16_3_5_RCE_ALERT_FIX_CLOSEOUT_2026_09_27.md)<br>[T2](#third-party-and-platform-records), [T3](#third-party-and-platform-records) | Scans run on changes and have led to recorded fixes. Open findings remain; detail withheld. |  |
| CC7.2 | Unusual activity monitored | **Partial** | production | [SENTRY_SETUP_2026_08_20.md](/docs/readiness/SENTRY_SETUP_2026_08_20.md)<br>[FARO_OBSERVABILITY_CLOSEOUT_2026_11_26.md](/docs/readiness/FARO_OBSERVABILITY_CLOSEOUT_2026_11_26.md) | Error tracking only; no security alerting record found. | R10 |
| CC7.3 | Events assessed | **Met** | repository | [KNOWLEDGE_HUB_UPLOAD_PERSISTENCE_INCIDENT_CLOSEOUT_2026_07_26.md](/docs/readiness/KNOWLEDGE_HUB_UPLOAD_PERSISTENCE_INCIDENT_CLOSEOUT_2026_07_26.md)<br>[LOCKFILE_DEPLOY_PIPELINE_INCIDENT_CLOSEOUT_2026_08_06.md](/docs/readiness/LOCKFILE_DEPLOY_PIPELINE_INCIDENT_CLOSEOUT_2026_08_06.md)<br>[SECURITY_EVENT_TRIAGE.md](SECURITY_EVENT_TRIAGE.md)<br>[SONARCLOUD_FINDINGS_REVIEW_2026_12_16.md](/docs/readiness/SONARCLOUD_FINDINGS_REVIEW_2026_12_16.md) | Every open security alert was assessed on 2026-12-24: 44 alerts, each with where it runs, whether it was an incident, and a decision. Earlier reviews on 27 September, 3 December and 16 December show this is repeated. Fixing them is a separate matter; details of open findings are withheld. | R07 |
| CC7.4 | Incident response | **Partial** | design | [INCIDENT_RESPONSE.md](/docs/INCIDENT_RESPONSE.md)<br>[SECURITY.md](/SECURITY.md) | A brief procedure exists, yet the security page says none does. Never exercised. | R07 |
| CC7.5 | Recovery | **Partial** | design | [BACKUP_DR.md](/docs/BACKUP_DR.md)<br>[BACKUP_RESTORE_DRILL.md](/docs/BACKUP_RESTORE_DRILL.md) | Scripts exist. No completed restore drill was found. | R18 |
| CC8.1 | Change management | **Partial** | CI | [CLAUDE.md](/CLAUDE.md)<br>[REPOSITORY_POLICY.md](/docs/REPOSITORY_POLICY.md)<br>[PRODUCTION_DEPLOY_EXCEPTION_POLICY.md](/docs/readiness/PRODUCTION_DEPLOY_EXCEPTION_POLICY.md)<br>[T1](#third-party-and-platform-records), [T10](#third-party-and-platform-records), [T11](#third-party-and-platform-records) | Pull requests and required checks are enforced; none of the last 40 merged pull requests had an approval. | R16 |
| CC9.1 | Business disruption | **Partial** | design | [BACKUP_DR.md](/docs/BACKUP_DR.md) | Targets are proposed, not tested. | R18 |
| CC9.2 | Supplier risk | **Partial** | design | [VENDOR_INVENTORY.csv](VENDOR_INVENTORY.csv) | Suppliers are listed and 17 public pages were searched by script. No assurance report was read. | R05 |
