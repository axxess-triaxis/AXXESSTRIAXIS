# AXXESS AI governance self-assessment

A self-assessment of AXXESS, an AI platform built and maintained by one person, against NIST AI RMF 1.0, ISO/IEC 42001:2023 and SOC 2 Security.

**It is not independent and it is not an audit.** It was drafted with AI help from the code at commit `0a5ac22`, on 24 December 2026. Entries marked `Awaiting founder` are not yet confirmed.

## Result

<!-- gaps:start (updated every day; edits here are overwritten) -->
| Framework | Met | Partial | Gap | Total |
|---|---|---|---|---|
| NIST AI RMF 1.0 | 15 | 48 | 9 | 72 |
| ISO/IEC 42001 clauses | 0 | 6 | 1 | 7 |
| ISO/IEC 42001 Annex A | 6 | 28 | 4 | 38 |
| SOC 2 Security | 7 | 23 | 3 | 33 |
| **All** | **28** | **105** | **17** | **150** |

**Last checked:** 2026-12-23 (UTC), by the [UiPath bot](/automation/uipath-governance-check/README.md). The records are complete and consistent, and nothing is overdue.

**Next target date:** 2027-01-08, for J09 in the [treatment plan](RISK_TREATMENT_PLAN.md).
<!-- gaps:end -->

Where two statuses were arguable, the lower one was used. Twelve rows are Partial only because draft documents now exist. The first pass was 12 Met, 109 Partial and 29 Gap, and the baseline was 12, 120 and 18.

## Documents

| Document | What it holds |
|---|---|
| [Baseline](BASELINE_2026_12_24.md) | The levels on 24 December 2026, for measuring progress |
| [Gap assessment](GAP_ASSESSMENT.md) | All 150 rows, with evidence and links to outside records |
| [Roadmap by completion band](ROADMAP_BY_BAND.md) ([data](PARTIAL_BANDS.csv)) | Partial rows scored and ordered for closing, then the gaps |
| [System card](SYSTEM_CARD_KNOWLEDGE_ANSWERS.md) | What the main AI feature does, its results and limits |
| [AI measures and limits](AI_MEASURES.md) | What is measured, targets and missed targets |
| [Impact by AI use](AI_USE_IMPACT.md) | Who could be harmed by each of 9 uses |
| [AI supplier controls](AI_SUPPLIER_CONTROLS.md) | What limits each AI supplier |
| [Risk treatment plan](RISK_TREATMENT_PLAN.md) | Actions and target dates for the 16 risks being treated |
| [Incident notice plan](INCIDENT_NOTICE.md) | Approved: who is told, and when. No contact named yet |
| [Security policy](SECURITY_POLICY.md) | In force from 24 December 2026 |
| [Security event triage](SECURITY_EVENT_TRIAGE.md) | Every open alert, assessed, with a decision |
| [AI resource inventory](AI_RESOURCE_INVENTORY.md) | Tools, hosting, data and people behind the AI |
| [Corrective actions](CORRECTIVE_ACTIONS.md) | Problems, causes, fixes and checks |
| [AI data management](AI_DATA_MANAGEMENT.md) | Data used to build and test AI |
| [Security wording recheck](SECURITY_WORDING_RECHECK_2026_12_24.md) | Public statements compared with the code |
| [Excel workbook](https://github.com/axxess-triaxis/AXXESSTRIAXIS/releases/download/governance-workbook/AXXESS_Governance_Workbook.xlsx) | The assessment as a spreadsheet. The link downloads a file |
| [UiPath governance check](/automation/uipath-governance-check/README.md) | A bot that checks these pages for errors and overdue dates |
| [Partial to Met roadmap](ROADMAP_TO_MET.md) | Which rows can reach Met first, and the record each needs |
| [24-hour roadmap](ROADMAP_24H.md) | The order for closing gaps |
| [AI use-case register](AI_USE_CASE_REGISTER.csv) ([guide](AI_USE_CASE_REGISTER_GUIDE.md)) | 9 AI uses, each with an owner, a decision and a review date |
| [Risk criteria](RISK_CRITERIA.md) and [risk register](RISK_REGISTER.csv) | Scoring rules, five test cases and 20 scored risks |
| [Impact assessment](IMPACT_ASSESSMENT_KNOWLEDGE_ANSWERS.md) | Draft for the highest-risk deployed AI use |
| [Supplier inventory](VENDOR_INVENTORY.csv) ([guide](VENDOR_INVENTORY_GUIDE.md)) | 27 suppliers and connected services |
| [Power BI risk board](powerbi/README.md) | The risks as a Kanban board, to open in Power BI Desktop |
