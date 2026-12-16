# Decision-to-Outcome Ledger

Governed by: `CLAUDE.md` (Decision Ledger -- Standing Rule). Created 2026-08-20. `CLAUDE.md` already
requires a `Decision: / Why: / What changed: / ...` block at the end of any session with a major call in
it -- this file is the running, queryable table those per-session blocks roll up into, so a later
session or report doesn't have to re-read every past session's transcript to find them.

## Row schema

| Decision | Date | Session/tool | Issue ID | Why | Outcome | Commit/PR | Verification | Closeout |
|---|---|---|---|---|---|---|---|---|

- **Session/tool**: which agent/tool made or executed the call (e.g. "Claude Code", "Codex").
- **Issue ID**: cross-reference to `docs/readiness/EVIDENCE_INDEX.md` where one exists.
- **Outcome**: use `docs/readiness/STATUS_TAXONOMY.md` vocabulary where the decision has a shippable
  outcome; for pure scope/boundary calls with no code artifact, describe the outcome in one line instead.

## Known standing architecture/scope decisions (seeded 2026-08-20)

These are decisions already in force per existing memory and CLAUDE.md content, listed here because the
founder's governance request named them explicitly as the kind of call this ledger should hold. Dates and
sourcing are as precise as currently available; several predate this ledger and are being recorded now,
not backfilled with invented specifics.

| Decision | Date | Session/tool | Issue ID | Why | Outcome | Commit/PR | Verification | Closeout |
|---|---|---|---|---|---|---|---|---|
| GitHub is source of truth; GitLab (where used) is mirror/fallback | Pre-existing, formalized in memory `project_github_source_of_truth.md` | Founder decision, applied by Claude Code | REPO-POLICY | Web/investor-demo/iOS/Android surfaces all need to sync to one canonical history; mobile is exempt while DUNS-blocked | Standing policy | N/A (policy, not a shipped artifact) | Enforced via this session's own practice (all merges go through GitHub PRs) | `docs/REPOSITORY_POLICY.md` (this pass) |
| Demo mode is an explicit production-layer preview, not mock-auth leakage | Pre-existing, referenced across `docs/readiness/*` demo-mode language | Founder + Claude Code, multiple sessions | DEMO-MODE-BOUNDARY | Investor/demo domains need realistic walkthroughs without real tenant data risk | Standing architecture boundary | N/A (architectural convention, enforced per-feature) | Each feature's own tests assert demo-vs-real branching (e.g. `ProductAnalyticsSection.test.tsx`'s demo-mode branch tests) | Not centrally filed; enforced per-PR |
| Vercel deploy retry only on exact known-transient quota/rate-limit strings | Pre-existing operational practice | Claude Code, applied across multiple deploy sessions | DEPLOY-RETRY-POLICY | Blind retries on unrelated failures (lockfile, Turbopack, security gate) mask real defects instead of fixing them | Standing policy | N/A | This session's PR #266 merge: retried only after confirming via githubstatus.com that the specific 503 was a GitHub-side outage, not a code failure | `docs/readiness/VERCEL_RETRY_EVIDENCE_TEMPLATE.md`, `docs/readiness/PRODUCTION_DEPLOY_EXCEPTION_POLICY.md` (this pass) |
| Live HTTP 200 (or expected status) required after a workflow reports success, before calling a deploy verified | Pre-existing operational practice, applied consistently this session (PR #264, #265, #266 deploy verification) | Claude Code | DEPLOY-VERIFY-POLICY | A green GitHub Actions run does not guarantee the Vercel deployment is actually serving traffic correctly -- proven necessary when PR #264's merge commit had no populated GitHub check-run status despite a real successful deploy | Standing policy | #264, #265, #266 | `curl`/`Invoke-WebRequest` checks performed after each of those three merges, documented in this session's own responses | `docs/readiness/CI_DEPLOYMENT_LEDGER.md` (this pass) |
| No blind retry for lockfile, Turbopack compile, or supply-chain/security-gate failures | Pre-existing operational practice | Claude Code | DEPENDENCY-RETRY-POLICY | These failure classes are almost always a real defect (wrong lockfile state, genuine compile error, genuine vulnerability), not infra flake -- retrying without investigating risks shipping a broken or vulnerable build | Standing policy | N/A | N/A (a stop-and-investigate rule, not a shipped check) | `docs/readiness/DEPENDENCY_POLICY.md` (this pass) |

## Governance-scaffold decision (this session, 2026-08-20)

| Decision | Date | Session/tool | Issue ID | Why | Outcome | Commit/PR | Verification | Closeout |
|---|---|---|---|---|---|---|---|---|
| Build the 30-item Paxel evidence-governance scaffold as schemas + real seeded entries, not a bulk historical backfill | 2026-08-20 | Claude Code | GOVERNANCE-EVIDENCE-SCAFFOLD | Retroactively assigning issue IDs and evidence chains to ~891 commits of pre-existing history would require inventing identifiers and evidence that were never tracked at the time -- a direct violation of CLAUDE.md's "do not invent missing evidence" rule this exact request is meant to reinforce | Implemented locally | This commit | Each new file's content checked against real repo state (`git log`, `git ls-files`, `gh api`) before writing | This file + `docs/readiness/EVIDENCE_INDEX.md` |
| Park the Sentry server-side capture investigation rather than continue indefinitely | 2026-08-20 | Founder, executed by Claude Code | SENTRY-INSTRUMENTATION | Root cause narrowed to a real, named finding (`Sentry.getClient()` returns no client in the Route Handler context in production, likely Turbopack-related) but not fully resolved; founder explicitly chose to move to other open bugs (A-107, A-67) rather than keep digging | Deployed, known gap tracked, not silently dropped | #272, #273, #274 | Diagnostic evidence (client-init false, flush() false, DSN confirmed present) recorded in `docs/readiness/SENTRY_SETUP_2026_08_20.md` "Known gap" section before parking | `docs/readiness/SENTRY_SETUP_2026_08_20.md` |

## Note on Lite/X0 and MCP boundary decisions named in the founder's request

The founder's governance message named several specific architecture calls as examples for this ledger
("Lite excluded from Agentic MCP admin", "X0/full enterprise owns MCP3"). These were not independently
re-verified against current code in this pass -- adding them here with invented dates or commit
references would itself violate the Evidence Chain rule. If these are still-standing boundaries, the
next session that touches Lite/MCP scope should add a properly sourced row (real commit, real PR, real
date) rather than this ledger asserting them from the founder's paraphrase alone.

## Investor EOD sync decision (2026-10-29)

| Decision | Date | Session/tool | Issue ID | Why | Outcome | Commit/PR | Verification | Closeout |
|---|---|---|---|---|---|---|---|---|
| Keep investor on landing's commit via a gated EOD safety-net workflow, and make demo data date-relative, instead of changing investor's env or Vercel settings | 2026-10-29 | Founder request, executed by Claude Code | INVESTOR-EOD-SYNC | Research showed investor and landing ran the same commit (`8fe2f25`) yet investor read as months behind because `src/demo/demoDataset.ts` pinned every seeded date to 2026-07-04; separately, landing is also deployed by the Vercel Git integration ahead of CI, so investor can trail landing until the CI chain finishes | Merged and deployed; both domains verified on `585fa2b`; dry-run dispatch passed; scheduled run and live deploy path not yet verified | #435 (`585fa2b`) | Unit tests for every sync gate and the partition guard; Actions run 40883740362 (dry run, `in-sync`); Actions run 40883726090 (merge deploy, all jobs success); Vercel deployment SHAs on both domains; live investor `/tasks` dates current | `docs/readiness/INVESTOR_EOD_SYNC_CLOSEOUT_2026_10_29.md` |

## Paxel 9.5 practice standards (2026-11-01)

| Decision | Date | Session/tool | Issue ID | Why | Outcome | Commit/PR | Verification | Closeout |
|---|---|---|---|---|---|---|---|---|
| Adopt the Paxel 9.5 Practice Standards as a standing rule in `CLAUDE.md` and mirror them in the closeout template, PR template, test governance, governance summary and contributing guide | 2026-11-01 | Founder request, executed by Claude Code | PAXEL-9-5 | Paxel Report #28 (`results/z3w3ytji`) found outcomes tracked for only 8 of 19 option choices and 1 of 21 product insights, 0.59 unresolved errors per planned session, a deploy record closed at "ready" without a live check, and 21 bare "Try again" prompts; Claude Code's axis estimate (not YC's) averaged 7.2 | Adopted. Reviewed 2026-11-15 in Report #32: partly followed (regression-test-first, staging live checks and dated outcomes followed in PR #504; plan-first well below 95% in desktop sessions running in auto mode; 12 bare retry or re-check prompts in the window). Pending, review by 2026-11-29 | This branch (`docs/paxel-9-5-practice-standards`) | Docs-only path check over the changed files | `docs/readiness/PAXEL_REPORT_28_BEHAVIORAL_ANALYSIS_2026_11_01.md`; review: `docs/readiness/PAXEL_REPORT_32_BEHAVIORAL_ANALYSIS_2026_11_15.md` |

From 2026-11-01, under rule 6 of that standard, a new row's Outcome is either the observed result or
`Pending, review by <date>` at most 14 days out, and a weekly pass closes or re-dates Pending rows.
Existing rows are not rewritten.

## Stack E2E on staging (2026-11-04)

| Decision | Date | Session/tool | Issue ID | Why | Outcome | Commit/PR | Verification | Closeout |
|---|---|---|---|---|---|---|---|---|
| Every Callismatic lead becomes an AXXESS task, whatever needs_decision says | 2026-11-04 | Founder decision, executed by Claude Code | #452 | A clear buyer was marked as not needing a person in 20 of 23 tries, with no error | Working on staging. Pending on production, review by 2026-11-18 | STILL#7, STILL#8 (`f4e6dfe`) | 70 STILL tests, AWS pattern test, 3 clean runs, one deliberate failure | `docs/readiness/STACK_E2E_STAGING_CLOSEOUT_2026_11_04.md` |

## Access and audit integrity (2026-11-06)

| Decision | Date | Session/tool | Issue ID | Why | Outcome | Commit/PR | Verification | Closeout |
|---|---|---|---|---|---|---|---|---|
| `public.users` is the single source of truth for access, kept in step by a database trigger | 2026-11-06 | Founder chose the fix group, executed by Claude Code | ACCESS-AUDIT-INTEGRITY | Suspending and demoting did not remove database access, because the API and RLS read different role stores | Works locally. Pending on production, review by 2026-11-20 | #456 (`590e976`) | API round 54 of 54, `verify-access-integrity.mjs` 44 of 44, local only | `docs/readiness/ACCESS_AND_AUDIT_INTEGRITY_CLOSEOUT_2026_11_06.md` |
| Members write audit rows only through an RPC that takes the actor from the token, and only refused writes are logged, not refused reads | 2026-11-06 | Claude Code, in the approved plan | ACCESS-AUDIT-INTEGRITY | Non-admin audit writes failed silently and direct inserts could name someone else. Pages make refused reads routinely, which would flood the log | Works locally. Pending on production and log volume, review by 2026-11-20 | #456 (`590e976`) | 30 lead creates added 30 rows, forged insert 403, local only | `docs/readiness/ACCESS_AND_AUDIT_INTEGRITY_CLOSEOUT_2026_11_06.md` |
| Employees use the CRM and see only their own leads, with no new Sales role | 2026-11-06 | Founder chose, executed by Claude Code | API-ROLE-CHECKS | 30 sales agents could not open `/crm` yet could read each other's deal values through the API | Works locally: each agent reads exactly their own deal. Pending on real use, review by 2026-11-20 | #457 (`c68f63c`) | Round 163/163, local only | `docs/readiness/API_ROLE_CHECKS_CLOSEOUT_2026_11_06.md` |
| `Manager` keeps the financial watchlist until a finance role exists, against the audit matrix's `N` | 2026-11-06 | Approved plan, executed by Claude Code | API-ROLE-CHECKS | The only alternative locks the finance head out, because AXXESS has no finance role | Works locally. Pending M23, review by 2026-11-20 | #457 (`c68f63c`) | Round 163/163, local only | `docs/readiness/API_ROLE_CHECKS_CLOSEOUT_2026_11_06.md` |
| Employees see only their own tasks, projects and meetings, with projects kept in although the audit lets Employees read all projects | 2026-11-06 | Founder chose, executed by Claude Code | API-ROLE-CHECKS | The audit asks for assigned-only tasks. `tasks_sprint5_employee_write` also let every Employee change any task | Works locally: an Employee cannot read, change or delete a colleague's task. Pending on real use, review by 2026-11-20 | #457 | Integrity 105/105, round 163/163, local only | `docs/readiness/API_ROLE_CHECKS_CLOSEOUT_2026_11_06.md` |
## Investor and landing parity (2026-11-05)

| Decision | Date | Session/tool | Issue ID | Why | Outcome | Commit/PR | Verification | Closeout |
|---|---|---|---|---|---|---|---|---|
| Investor stays in forced demo mode; par means the same code and features, with demo data | 2026-11-05 | Founder decision, executed by Claude Code | INVESTOR-LANDING-PAR | Production data on a public, no-login site would be a major security and product change | Partial: live investor check passed 2026-11-06, signed-in landing not compared. Pending, review by 2026-11-19 | #453, merged as `650b131` | See closeout | `docs/readiness/INVESTOR_LANDING_PAR_CLOSEOUT_2026_11_05.md` |
| Remove the dead `/admin/backups` link rather than build a page | 2026-11-05 | Claude Code, reported to founder | INVESTOR-LANDING-PAR | The wiring roadmap records no backup table, service or route, so a page would advertise an unbuilt feature | Pending, review by 2026-11-19 | #453, merged as `650b131` | See closeout | `docs/readiness/INVESTOR_LANDING_PAR_CLOSEOUT_2026_11_05.md` |

## Product Hunt launch tracker (2026-11-07)

| Decision | Date | Session/tool | Issue ID | Why | Outcome | Commit/PR | Verification | Closeout |
|---|---|---|---|---|---|---|---|---|
| Product Hunt launch numbers appear as a live, operator-only tile, with no history table yet | 2026-11-07 | Founder request, executed by Claude Code | PRODUCT-HUNT-TRACKER | They describe Triaxis's own listing, not customer data, and the existing tile pattern needs no migration | Pending, review by 2026-11-21 | Not merged | See closeout | `docs/readiness/PRODUCT_HUNT_LAUNCH_TRACKER_CLOSEOUT_2026_11_07.md` |

## Stack status page (2026-11-08)

| Decision | Date | Session/tool | Issue ID | Why | Outcome | Commit/PR | Verification | Closeout |
|---|---|---|---|---|---|---|---|---|
| The YC demo's staging minute uses a new `/admin/stack` page built on existing audit records | 2026-11-08 | Founder request, executed by Claude Code | STACK-STATUS-PAGE | Founder asked for schema, stats and workflow runs on staging | Partial: merged, deployed, 5 stack scenarios pass on staging; signed-in view pending. Review by 2026-11-22 | PR #459, `c2bc70c`; staging `eec34ae` | See closeout | `docs/readiness/STACK_STATUS_PAGE_CLOSEOUT_2026_11_08.md` |

## App E2E suite on staging (2026-11-15)

| Decision | Date | Session/tool | Issue ID | Why | Outcome | Commit/PR | Verification | Closeout |
|---|---|---|---|---|---|---|---|---|
| Specs needing a demo-mode build skip on staging instead of being rewritten for live data | 2026-11-15 | Claude Code, from the triage task | E2E-STAGING-TRIAGE | CI runs them only on demo builds; "Dibrugarh" is demo-only sample data, not a seed row | 25 skips on staging, CI coverage unchanged. Pending, review by 2026-11-29 | #504 (`d41898e3`) | Staging run 5: 18 passed, 25 skipped, 3 failed | `docs/readiness/E2E_STAGING_TRIAGE_CLOSEOUT_2026_11_15.md` |
| Create, update and save messages stay visible after the list reloads | 2026-11-15 | Claude Code, product bug found in triage | E2E-STAGING-TRIAGE | The reload cleared the toast in the same render, so no user ever saw it, since Sprint 7 | Working on staging (`94b003c4`). Pending on production, review by 2026-11-29 | #504 (`d41898e3`) | Unit regression test fails on the old code and passes now; "Task created." and "Project created." seen on staging in run 3 | `docs/readiness/E2E_STAGING_TRIAGE_CLOSEOUT_2026_11_15.md` |
| Seeded e2e runs use one worker, and sign-out scope stays global pending founder decision | 2026-11-15 | Claude Code; scope question to founder | E2E-STAGING-TRIAGE | Global logout revoked parallel tests' sessions (run 1) | "Sign in required" mid-test gone in runs 2 to 5. Pending founder decision, review by 2026-11-29 | #504 (`bb0a7212`) | Runs 2 to 5 | `docs/readiness/E2E_STAGING_TRIAGE_CLOSEOUT_2026_11_15.md` |
| Sign out ends only the current device's session (`scope=local`) | 2026-11-15 | Founder decision ("No" to ending every device), executed by Claude Code | E2E-STAGING-TRIAGE | Supabase's default global logout signed users out everywhere | Code and unit test ready; not yet deployed. Pending, review by 2026-12-02 | #541 (`faf224df`) | `serverSession.test.ts` regression test fails on the old call, passes now; standard suite 2315/2315 | `docs/readiness/E2E_STAGING_TRIAGE_CLOSEOUT_2026_11_15.md` |
| The knowledge-hub e2e test uploads its own document instead of needing a documents seed | 2026-11-15 | Founder decision ("Upload its own"), executed by Claude Code | E2E-STAGING-TRIAGE | No seed file creates documents | Passing on staging: run kh2, 2 of 2 (2026-11-18). Pending in the full suite, review by 2026-12-02 | #541 (`faf224df`, `6710bdcb`) | Staging runs kh1 (1 passed, 1 failed: 5 s load wait) and kh2 (2 passed) | `docs/readiness/E2E_STAGING_TRIAGE_CLOSEOUT_2026_11_15.md` |
| Document text extraction loads the PDF library only for PDFs, and the route bundles its canvas module and PDF.js worker | 2026-11-19 | Claude Code, from the staging log investigation; founder approved the staging deploy and the merge | DOC-EXTRACT | Staging Vercel logs: `/api/documents/extract` returned 500 on every upload; nothing was indexed | Working on staging: run13, 3 of 3 knowledge-hub tests including a real PDF. Production deployed; upload check pending, review by 2026-12-03 | #543 (`443e18d1`) | Unit regression test fails on the old code and passes now; staging runs 10 to 13 | `docs/readiness/E2E_STAGING_TRIAGE_CLOSEOUT_2026_11_15.md` |

## Vercel function region (2026-11-15)

| Decision | Date | Session/tool | Issue ID | Why | Outcome | Commit/PR | Verification | Closeout |
|---|---|---|---|---|---|---|---|---|
| Run Vercel functions in `syd1`, next to the production database | 2026-11-15 | Founder approved, executed by Claude Code | VERCEL-REGION | Functions ran in `iad1` while databases are in Tokyo and Sydney; staging API calls took 1 to 3 s each | Working on staging (`bom1::syd1`, medians 25 to 30% faster). Production pending founder spot check, review by 2026-11-29 | #505 (`08eb7f8d`) | Staging probe before and after | `docs/readiness/VERCEL_FUNCTION_REGION_CLOSEOUT_2026_11_15.md` |

## Lead sourcing as agent and MCP (2026-11-17)

| Decision | Date | Session/tool | Issue ID | Why | Outcome | Commit/PR | Verification | Closeout |
|---|---|---|---|---|---|---|---|---|
| Lead sourcing runs as three MCP tools plus a scheduled Lambda crawler that pulls runs over HTTPS with a Bearer secret, not the planned SQS push | 2026-11-17 | Founder-approved plan, executed by Claude Code | LEAD-SOURCING-MCP | Vercel needs no AWS credentials; Chromium and multi-minute crawls don't fit a Vercel function | Merged and deployed to production, inert until the migration runs and the worker deploys. Staging end-to-end pending founder secrets. Review by 2026-12-01 | #524 (`c5d76c75`), #525 (`ed78e12f`) | 2300 of 2300 tests, CI all pass, production routes return 401 without the worker secret | `docs/readiness/LEAD_SOURCING_AGENT_MCP_CLOSEOUT_2026_11_17.md` |
| `approve_sourced_leads` always needs a fresh human approval; standing grants and "Always Allow" never cover it | 2026-11-17 | Claude Code, from the founder's approve-before-import rule | LEAD-SOURCING-MCP | An agent must never be able to import leads on a grant it already holds | In code on production; not yet exercised live. Review by 2026-12-01 | #525 (`ed78e12f`) | MCP route test: pending even with a grant; approvals route test: no grant created | `docs/readiness/LEAD_SOURCING_AGENT_MCP_CLOSEOUT_2026_11_17.md` |

## Outreach business-hours send window (2026-11-17)

| Decision | Date | Session/tool | Issue ID | Why | Outcome | Commit/PR | Verification | Closeout |
|---|---|---|---|---|---|---|---|---|
| Outreach email sends only 09:00 to 18:00 local time: India Monday to Saturday, UAE Monday to Friday. Out-of-window enrollments wait with no log row and no budget used | 2026-11-17 | Founder-approved plan, executed by Claude Code | OUTREACH-SEND-WINDOW | The sender had no time-of-day rule; tick logs show sends at 16:04 UTC (21:34 IST), and the 30 leads queued on 2026-11-17 were due to start at 21:35 IST | Pending merge and deploy. Review by 2026-12-01 (reply rate and the first in-window sends) | #527 (`0ac379aa`) | Unit tests for both countries' hours and weekends, budget not used while waiting | `docs/readiness/OUTREACH_SEND_WINDOW_CLOSEOUT_2026_11_17.md` |

## Lead sourcing first production run (2026-11-18)

| Decision | Date | Session/tool | Issue ID | Why | Outcome | Commit/PR | Verification | Closeout |
|---|---|---|---|---|---|---|---|---|
| First production run on 30 fresh, founder-approved seeds (brokerages and clinics, India and UAE), verify_cap 0, worker deployed with its schedule off and invoked once by hand, founder picks imports | 2026-11-18 | Founder-approved plan, executed by Claude Code | LEAD-SOURCING-PROD-RUN1 | Staging was proven (#530); the GTM pivot needs real leads in the live CRM | Done: 30 queued, 26 sites reached, 8 candidates, 0 credits; founder imported 7 (skipped 1 mislabelled role inbox); 0 sequence enrolments; schedule DISABLED | #532 (`8f6237f1`), stack `axxess-lead-sourcing-prod`, run `cc7a2676`; fix #533 | `source_leads` output; Lambda invoke 200; approval `49b19763` executed; prod CRM 76 -> 83 | `docs/readiness/LEAD_SOURCING_PROD_RUN1_CLOSEOUT_2026_11_18.md` |

## Lead sourcing staging end-to-end test (2026-11-18)

| Decision | Date | Session/tool | Issue ID | Why | Outcome | Commit/PR | Verification | Closeout |
|---|---|---|---|---|---|---|---|---|
| Prove the lead-sourcing path on staging with 20 known batch 5 companies plus an exclusion canary, verify_cap 0, and a human-approved import of 2 candidates; no production run, no schedule | 2026-11-18 | Founder-approved plan, executed by Claude Code | LEAD-SOURCING-E2E | The worker was deployed (#529) but no run had ever gone through queue, crawl, report and approval | Passed: queued 20, excluded 1; done in 60 s with 0 credits; 20/20 names and emails match batch 5 (same crawler code, so this shows reproduction, not independent accuracy); 2 leads imported after the founder's approval, 0 sequences | Staging `81679518`, run `592aed06`; code from #529 (`dd25d70e`) | MCP `source_leads` / `get_sourcing_run` output; Lambda invoke `{"claimed":true,"status":200}`; staging `/api/crm/leads` = 2, `/api/outreach/sequences` = 0 | `docs/readiness/LEAD_SOURCING_STAGING_E2E_CLOSEOUT_2026_11_18.md` |

## Lead sourcing v2: automatic discovery on schedules, to production (2026-11-19)

| Decision | Date | Session/tool | Issue ID | Why | Outcome | Commit/PR | Verification | Closeout |
|---|---|---|---|---|---|---|---|---|
| Ship scheduled discovery (gpt-oss-20b on Bedrock + AgentCore web search) with auto-import and no enrolment, for all orgs with monthly caps | 2026-11-19 | Founder-approved plan, executed by Claude Code | LEAD-SOURCING-V2 | Founder: "fully automated and on Bedrock... set it on schedule"; Anthropic blocked on the account, so the cheapest oss model per founder | Live in production; staging schedule fired on its own (11:30 UTC, `due:1, started:1`) and auto-imported 1 lead; prod worker tick clean | #535, #536, #538, #539, #540; `main` `afd0c898` | 2373 tests, 24 of 24 PR checks, staging runs `1c8c5775`, `1f823eb2`, `09a9ad4f`, prod tick 12:12 UTC | `LEAD_SOURCING_V2_PRODUCTION_CLOSEOUT_2026_11_19.md` |
| Fix three faults found on staging before production: two false contact names and a crawl crash | 2026-11-19 | Claude Code | LEAD-SOURCING-V2 | Staging imported "Approved Maintenance Works" and "Popular Search" as people; a browser render ended a run with `Runtime.NodeJsExit` | Fixed; each new test fails on the old code; the 09a9ad4f crawl rendered 2 pages without a crash. Names stay rule-based, so more false names are expected and are handled by Remove | `23b3c2b2`, `bfe64637`, `368cb82e` | Unit tests plus the live White & Co page now giving no name | Same |

## Stack E2E on a weekly schedule (2026-11-19)

| Decision | Date | Session/tool | Issue ID | Why | Outcome | Commit/PR | Verification | Closeout |
|---|---|---|---|---|---|---|---|---|
| Run the cross-product staging test (AXXESS, Callismatic, Omnidamus, STILL) from GitHub every Monday 03:30 UTC, with a GitHub issue opened on failure | 2026-11-19 | Founder: "Yes, weekly", "Yes, set it up"; executed by Claude Code | STACK-E2E-WEEKLY | Founder asked whether the harness works at the meta level; the test had only ever run from the founder's laptop and nothing checked the four products together on a schedule | Passed: first GitHub run 44535298156, 5 of 5 scenarios in 7.7 min (lead to task, Omnidamus conversation to task with no real send, duplicate makes one task, spam makes none, malformed event reaches the failure queue) | #548; AWS stack `axxess-stack-e2e-github-role` (OIDC role `axxess-stack-e2e-github`, staging environment only, five staging actions) | `aws cloudformation validate-template`; GitHub run 44535298156 | This row. Open: Callismatic lead labelling can still vary, so a weekly failure may be a model wobble rather than a break. Secrets were set by the founder; the Callismatic staging admin key rotation is founder-reported, not verified here |
| Set org B up by SQL for the two-organization stack test instead of waiting for the operator panel | 2026-11-24 | Founder ran it, proposed by Claude Code | CUSTOMER-FIREABLE-STACK | The panel did not appear on staging and the test needs only the stored settings | Passed on staging: run 45347097022, 7 of 7. Panel cause: Pending, review by 2026-12-08 | #557, merge `b482c7b1` | One task in org B, none in org alpha, forged results 409, 404 and 401 | `STACK_TWO_ORG_E2E_CLOSEOUT_2026_11_24.md` |

## RAG gate runs real retrieval (2026-11-24)

| Decision | Date | Session/tool | Issue ID | Why | Outcome | Commit/PR | Verification | Closeout |
|---|---|---|---|---|---|---|---|---|
| Replace the self-passing RAG release gate with one that runs production retrieval on a disposable Supabase stack; no LangChain, LangGraph or MongoDB | 2026-11-24 | Founder intent, executed by Claude Code | RAG-REAL-GATE | The old gate scored observations built from its own fixtures, so its passes were not evidence and later comparisons had no honest baseline | Gate passes on real retrieval and fails on real breakages. Merged 2026-11-25 as `306f2c89`, deployed; signed-in check: Pending, review by 2026-12-08 | #574, measured on `5b1e7dcf` | CI runs 45447751231 (red first), 45451898878 (pass, 9 of 9 breakage runs caught), 45452956838 (pushed break failed) | `RAG_RETRIEVAL_GATE_CLOSEOUT_2026_11_24.md` |
| Enforce the `rag_release_gates` admin rule in `POST /api/rag/evaluation` with the existing `canManageOrganization` helper | 2026-11-25 | Founder-approved plan, executed by Claude Code | RAG-REAL-GATE | The route writes with the service role, so the admin-only RLS policy never applied and any signed-in user could record gate results | Non-admins get 403 and nothing is written. Merge: Pending, review by 2026-12-08 | `5c287e92` (red), `cb266df3` (fix), stacked on #574 | 6 of 15 route tests failed before, 15 of 15 pass after; full suite 2585 of 2585 with `--pool=forks` | `RAG_RETRIEVAL_GATE_CLOSEOUT_2026_11_24.md` |

## Chunk full text, rank fusion and abstention (2026-11-25)

| Decision | Date | Session/tool | Issue ID | Why | Outcome | Commit/PR | Verification | Closeout |
|---|---|---|---|---|---|---|---|---|
| Any-word full text over chunk bodies, coverage-gated rank fusion and two-signal semantic abstention, chosen on golden v1 and reported on held-out v2. Full-text abstention was measured, failed v2, and became a review flag | 2026-11-25 | Founder intent ("Start stacked now"), executed by Claude Code | RAG-RETRIEVAL-QUALITY | Full text served 9 of 108 questions, codes ranked low, nothing abstained | Measured, see closeout. Merged 2026-11-25 as `54b62521` and deployed; inactive until the migration. Migration: Pending, review by 2026-12-09 | #575 | RAG gate runs listed in the closeout | `RAG_RETRIEVAL_QUALITY_CLOSEOUT_2026_11_25.md` |

## Approval load (2026-11-25)

| Decision | Date | Session/tool | Issue ID | Why | Outcome | Commit/PR | Verification | Closeout |
|---|---|---|---|---|---|---|---|---|
| Auto-fix on without asking, and 50 to 70% fewer approval questions by doing reversible steps and batching the rest; critical actions still asked every time, except merges covered below | 2026-11-25 | Founder instruction, executed by Claude Code | APPROVAL-LOAD | In the RAG retrieval session the agent asked 9 next-step questions between its gate passing and the docs PR, and one merge took more than one ask | Pending, review by 2026-12-09: count questions per session against 9 | #578 | Baseline, counted from that session's next-step questions: Auto-fix 2, #574 merge 4, deploy check 1, #575 merge 1, docs PR 1; 9 in all | This row |
| Merge fully ready PRs without waiting for an explicit request, with "fully ready" defined in `CLAUDE.md` and the merge-triggered deploy included | 2026-11-25 | Founder instruction, executed by Claude Code | MERGE-WHEN-READY | Most approval questions were about merges already green | #578 merged as `34697c95`; deploy run 45581736310 success; landing, investor and lite HTTP 200 at 2026-11-25T09:34Z. Rule: Pending, review by 2026-12-09: merges made, live checks, reverts | #578 | Open PRs audited 2026-11-25 (20 open): reasons recorded in the session report | This row |
| README refresh on a schedule: profile every 2 days, active repositories weekly, this repository every 2 days; GitHub stats at the end of each active day. Each run rewrites one marked block from public GitHub data. Here it opens a README-only pull request, runs Repository Quality on it and merges it, without redeploying | 2026-11-25 | Founder instruction, executed by Claude Code | README-REFRESH | Public pages should match current work | Profile repository: merged, manual runs passed 2026-11-25 (profile 45582673217; activity check answered `active=true`). This repository: Pending, review by 2026-12-09: first scheduled runs, refreshes merged, any change outside the block | This PR; axxess-triaxis/axxess-triaxis#17, #18 | `scripts/readme-activity.test.mjs` 8 of 8 and lint, locally | This row |

## Approved calls from revoked agent keys (2026-11-25)

| Decision | Date | Session/tool | Issue ID | Why | Outcome | Commit/PR | Verification | Closeout |
|---|---|---|---|---|---|---|---|---|
| Check the agent connection when an approved call runs, and before an Always Allow grant: revoked, missing or without the capability means failed, not run | 2026-11-25 | Claude Code finding, founder chose to fix it | AGENT-REVOKED-APPROVALS | A key revoked while its call waited still had the call run on approval | Shipped 2026-11-26: #583 merged as `aa90680f`, deploy run 45814407393, live check 11:58 UTC passed. Refusing a real revoked key: Pending, review by 2026-12-09 | #583, `3a5a55a6` (red), `5e303380` (fix) | 3 of 24 tests failed on the old code, all pass on the new; full suite 2674 of 2674 with `--pool=forks --maxWorkers=2` | `REVOKED_AGENT_APPROVALS_CLOSEOUT_2026_11_25.md` |

## Server-side AI routing context (2026-11-25)

| Decision | Date | Session/tool | Issue ID | Why | Outcome | Commit/PR | Verification | Closeout |
|---|---|---|---|---|---|---|---|---|
| Build the AI routing context on the server from an allowlist; the tenant policy is server-only and a caller can only raise sensitivity | 2026-11-25 | Founder-approved plan (step A0), executed by Claude Code | AI-ROUTING-CONTEXT | The prompt classifier planned next needs one place that decides routing | Pending, review by 2026-12-09 | #580 | Regression tests 8 failed, 10 passed before; all pass after | After deploy |

## LangSmith tracing, local only (2026-11-25)

| Decision | Date | Session/tool | Issue ID | Why | Outcome | Commit/PR | Verification | Closeout |
|---|---|---|---|---|---|---|---|---|
| Trace Copilot and all `routeAiRequest` calls in LangSmith from a developer machine only, with masked content; refused in code anywhere else. Tracing only: the 2026-11-24 "no LangChain" decision for the RAG gate still holds | 2026-11-25 | Founder choice, executed by Claude Code | LANGSMITH-TRACING | Tenants default to zero data retention and LangSmith stores what it receives | Shipped off in production (landing, investor and lite). Usefulness pending, review by 2026-12-09 | #584 (`b677d0f6`) | Live traces read back from LangSmith 2026-11-25 10:53 to 11:00 UTC; nothing stored in the two off modes | `docs/readiness/LANGSMITH_TRACING_CLOSEOUT_2026_11_25.md` |

## Docs PR Vercel status exception (2026-11-26)

| Decision | Date | Session/tool | Issue ID | Why | Outcome | Commit/PR | Verification | Closeout |
|---|---|---|---|---|---|---|---|---|
| Add one named exception to Merge When Ready condition 2: on a `docs/**` PR that changes only `docs/` or `.md` files and has no per-project Vercel status, Vercel's consolidated status `Vercel Deployments – AXXESS TRIaxis powered by Triaxis Ventures` left pending ("Required and affected projects deploying") counts as the usual skip, checked by `scripts/docs-pr-vercel-skip.mjs`. Chosen over a dashboard change (turn the consolidated status off) and over re-enabling docs previews | 2026-11-26 | Founder yes in this session; executed by Claude Code | DOCS-PR-VERCEL-STATUS | Since #590 no project deploys `docs/**`, so Vercel never resolves the status (#582, #592, #597); every docs PR needed a founder yes. Vercel documents no repo-only way to resolve it | Pending, review by 2026-12-10: count docs PRs merged under the exception without a founder prompt, and any where the script refused | see PR, branch `chore/docs-pr-vercel-status-skip` | `scripts/docs-pr-vercel-skip.test.mjs`; script run on a test docs PR (closeout) | `DOCS_PR_VERCEL_STATUS_CLOSEOUT_2026_11_26.md` |

## Vercel deploy budget (2026-11-26)

| Decision | Date | Session/tool | Issue ID | Why | Outcome | Commit/PR | Verification | Closeout |
|---|---|---|---|---|---|---|---|---|
| Stay on Vercel's free plan. To get under its 100-a-day cap, stop creating deployments no one uses: no Git deployments for `docs/**` and `dependabot/**` branches; each production site built once per merge (landing on Git only); previews on the landing project only, once the founder disconnects Git on investor and the app. No `ignoreCommand`, because Vercel counts a canceled build as a full deployment | 2026-11-26 | Founder-approved plan, executed by Claude Code | VERCEL-DEPLOY-BUDGET | 440 deployments in the 7 days to 2026-11-26 04:33 UTC (144 on 2026-11-25); production deploy of `754524ff` refused (run 45587323339) | Pending, review by 2026-12-03 (re-run `node scripts/measure-vercel-deployments.mjs --days 7`; expected about 351 with the repo part alone, about 161 after both dashboard steps) | PR for branch `ci/vercel-deploy-budget` | `scripts/vercel-deploy-budget.test.mjs` (dry run on last week's branches), `scripts/investor-sync-lib.test.mjs` | `docs/readiness/VERCEL_DEPLOY_BUDGET_CLOSEOUT_2026_11_26.md` |

## Ops agent MCP server support (2026-11-25)

| Decision | Date | Session/tool | Issue ID | Why | Outcome | Commit/PR | Verification | Closeout |
|---|---|---|---|---|---|---|---|---|
| Make agent `tools/call` retries safe with a caller key stored in the existing UNIQUE `idempotency_key`, and let an agent read its own pending call through an opt-in tool; `executed` without a result is `unknown` | 2026-11-25 | Founder-approved plan, executed by Claude Code | OPS-AGENT-B1 | A client retrying after a timeout created a second approval request and could not read the decision or result | Shipped 2026-11-26: #579 merged as `1610d821`, deploy run 45817267599, live check 12:26 UTC passed. Use by a real worker: Pending, review by 2026-12-09 (first staging run) | #579, `5ed8df9f` (red), `ec13fe28` (implementation) | 24 of 32 tests failed on the old code, all pass on the new; full suite 2656 of 2656 with `--pool=forks --maxWorkers=2` | `MCP_IDEMPOTENT_TOOL_CALLS_CLOSEOUT_2026_11_25.md` |

## Vector search benchmark (2026-11-27)

| Decision | Date | Session/tool | Issue ID | Why | Outcome | Commit/PR | Verification | Closeout |
|---|---|---|---|---|---|---|---|---|
| Keep pgvector; MongoDB numbers stay private and are only a latency comparison | 2026-11-27 | Founder-approved plan, executed by Claude Code | RAGBENCH | At 2k to 50k skewed synthetic rows the shipped function lost no rows: Postgres filtered first and sorted exactly, never using HNSW | Pending, review by 2026-12-10 (RAG gate flake RAGBENCH-1, then merge) | #585, `c5bca5ab` | CI run 45867443226 | `RAG_VECTOR_BENCHMARK_CLOSEOUT_2026_11_25.md` |

## Retire the vendored Callismatic copy (2026-12-05)

| Decision | Date | Session/tool | Issue ID | Why | Outcome | Commit/PR | Verification | Closeout |
|---|---|---|---|---|---|---|---|---|
| Delete `apps/callismatic` and `.github/workflows/callismatic.yml`. `github.com/axxess-triaxis/callismatic` is the only Callismatic source; AXXESS reaches the deployed service over HTTP (`src/services/outbound/callismaticClient.ts`) and STILL, which this change does not touch | 2026-12-05 | Founder-approved (step 4 of the AXXESS Suite refactor plan, `refactor-survey.md`), executed by Claude Code | SUITE-RETIRE-VENDORED-CALLISMATIC | The copy was last synced 2026-10-05 (`18d5fc72`) and had drifted: it lacked `auth.py`, `outbound.py`, `still_emit.py` and their tests, and 6 shared modules differed from the standalone repo. It was deployed nowhere, yet `callismatic.yml` ran CI on it. The standalone repo now has its own PR test gate (axxess-triaxis/callismatic#25) | Pending, review by 2026-12-19 (CI green on this PR and on `main` after merge; no workflow or import references `apps/callismatic`) | PR for branch `chore/retire-vendored-callismatic` | `git grep apps/callismatic` finds only this row and two dated historical ledgers; full verification is this PR's `ci.yml` (typecheck, lint, test, build) | This row (no separate closeout: removal only, no shipped behaviour) |

## Render staging scaffolding, no deploy (2026-12-06)

| Decision | Date | Session/tool | Issue ID | Why | Outcome | Commit/PR | Verification | Closeout |
|---|---|---|---|---|---|---|---|---|
| Add the repo side of the Render move as code only: a staging-only `render.yaml` (landing, investor, lite; Singapore; free; `autoDeploy: false`; secrets `sync: false`; `OUTREACH_SENDING_ENABLED=false`), `src/lib/deployEnv.ts` (Render or Vercel environment and commit), Vercel Analytics and Speed Insights rendered only on Vercel, LangSmith tracing refused on Render as on Vercel, and `.github/workflows/app-crons.yml` replacing the three Vercel crons, off until `APP_CRONS_ENABLED=true`. The Supabase URL split (plan step 1's last item) is the next PR | 2026-12-06 | Founder ruling 2026-12-01 ("any next deployment goes to Render+Firebase"), executed by Claude Code as step R1a of the AXXESS Suite plan | RENDER-R1A-SCAFFOLDING | All Vercel projects return 402 since 2026-11-30, so the sites cannot deploy anywhere today. Plan of record: `docs/readiness/RENDER_FIREBASE_MIGRATION_PLAN_2026_12_01.md` (#615), step 1 | Pending, review by 2026-12-20 (CI green here; then the founder's go-ahead for D3/D5 and a staging landing service that passes plan step 2's live check) | PR for branch `feat/render-r1a-scaffolding` | `src/lib/deployEnv.test.ts`; `langsmithTracer.test.ts` gains the Render case; this PR's `ci.yml` (typecheck, lint, test, build). Nothing deployed, no account or secret touched | `docs/readiness/RENDER_ENV_VARS.md` (env var names per staging service) |

## Split the Supabase base URL into data, auth and storage settings (2026-12-06)

| Decision | Date | Session/tool | Issue ID | Why | Outcome | Commit/PR | Verification | Closeout |
|---|---|---|---|---|---|---|---|---|
| Every `/rest/v1`, `/auth/v1` and `/storage/v1` call now takes its base URL from `src/lib/supabaseEndpoints.ts`: `NEXT_PUBLIC_AXXESS_DATA_API_URL`, `NEXT_PUBLIC_AXXESS_AUTH_URL` and `NEXT_PUBLIC_AXXESS_STORAGE_URL`, each falling back to `NEXT_PUBLIC_SUPABASE_URL`. None is set anywhere, so behaviour is unchanged. Edge Functions (`/functions/v1/embed`) stay on the project URL | 2026-12-06 | Founder ruling 2026-12-01 (Render + Firebase), executed by Claude Code as step R1b of the AXXESS Suite plan | RENDER-R1B-SUPABASE-URL-SPLIT | Migration plan step 1: step 6 moves data to self-hosted PostgREST, step 7 auth to Firebase and step 8 storage, one at a time; with one URL they could only move together | Pending, review by 2026-12-20 (CI green; the first real use is the staging data move, plan step 6) | PR for branch `feat/render-r1b-supabase-url-split` | `src/lib/supabaseEndpoints.test.ts`: fallback, independent moves, blank values, and a source scan that only the listed files read `NEXT_PUBLIC_SUPABASE_URL` directly; this PR's `ci.yml` | This row |

## Cloud-only code and one fixed pipeline (2026-12-06)

| Decision | Date | Session/tool | Issue ID | Why | Outcome | Commit/PR | Verification | Closeout |
|---|---|---|---|---|---|---|---|---|
| The code lives only on GitHub: no clone, checkout, worktree, pull, push, build or deploy on a local machine. Every change goes cloud session -> branch -> PR -> GitHub Actions checks -> merge to `main` -> hosted deploy (Render + Firebase per the 2026-12-01 ruling) -> live check. Production still deploys to Vercel, which has refused deploys since 2026-11-30, so until the hosted Render + Firebase step exists the pipeline ends at "merged with CI green" and every `main` workflow passing on the merge commit, except the blocked Vercel deploy, stands in for the live check. Paxel standard 8 changes from "own checkout" to "own cloud session and branch" | 2026-12-06 | Founder decision ("We have transferred all code from local to cloud... never push code to local and set fixed pipeline to cloud"), written up by Claude Code | CLOUD-ONLY-CODE | Local worktrees shared by parallel sessions put one session's commit on another's branch (2026-12-02, `bcb7a65b` on `fix/codeql-sonar-app-code`), and a memory-starved laptop crashed sessions and timed out GitHub calls. The founder has moved all code to the cloud | Pending, review by 2026-12-20 (no local checkout used in sessions after this date; the hosted Render + Firebase deploy step exists, or its gap is still stated) | PR for branch `docs/cloud-only-code-rule` | Docs-only: every path named in the rule checked against `main` at `554d7d68` (`render.yaml`, `.github/workflows/deploy-production.yml`, `ci.yml`); this change itself was made through the GitHub API with no local clone | `CLAUDE.md` "Cloud-Only Code and Fixed Cloud Pipeline -- Standing Rule" |

## NLP classifier A1: data, baselines and CI gate (2026-12-07)

| Decision | Date | Session/tool | Issue ID | Why | Outcome | Commit/PR | Verification | Closeout |
|---|---|---|---|---|---|---|---|---|
| Build step A1 of the approved multilingual sensitivity classifier as a gated experiment: synthetic data split by template family, frozen test set committed before training, targets fixed in `targets.json` before measuring, ported TS rules (parity-tested) vs logistic regression on frozen int8 `multilingual-e5-small`, trained and scored in Actions | 2026-12-07 | Founder-approved plan (A1), executed by Claude Code | NLP-CLASSIFIER-A1 | English substring rules label Hindi, Arabic and Assamese sensitive prompts `public`, so they can reach outside models | Pending, review by 2026-12-21. First run (47774410535) **missed 5 targets**: restricted precision 0.57 to 0.70 in all 4 gated languages (target 0.80) and hi restricted recall 0.944 (target 0.95). Passed: recall en/hi_latn/ar, macro F1 above rules everywhere, p95 10.5 ms. Founder chose fine-tuning; recipe fixed in `FINETUNE.md` (`4fbe775`) before it ran. Fine-tune run 47775605203 **also missed**: restricted recall en 0.944, hi 0.757, hi_latn 0.833, ar 0.812 (target 0.95); precision 0.93 to 1.00 and macro F1 0.77 to 0.84 now pass. Stopped again, per FINETUNE.md (one scored run); targets and frozen test unchanged. Founder chose a v2 dataset: 96 new families, a held-out frame set, and a v2 test split of 30 unseen families (12 restricted) frozen in `0da7703` (SHA-256 `b8317191…`), with v1 thresholds unchanged in `targets_v2.json`. The v2 procedure (`FINETUNE_V2.md`, `965f6e0`) was fixed before training. **v2 not yet scored**: timing (now, or after native review) is the founder's call | Draft PR #630, branch `feat/nlp-classifier-a1` | `workers/nlp-classifier/reports/results.md` (from run 47774410535); TS parity on 4,345 inputs (both frozen splits); pytest, ruff, mypy in `nlp-classifier.yml` | `workers/nlp-classifier/reports/` |

## Ops agent worker: durable overdue-work review (2026-12-07)

| Decision | Date | Session/tool | Issue ID | Why | Outcome | Commit/PR | Verification | Closeout |
|---|---|---|---|---|---|---|---|---|
| Add `workers/ops-agent`: a LangGraph worker (Python 3.12, Postgres checkpointer, AES-encrypted checkpoints) that lists overdue tasks, gathers Knowledge Hub evidence, proposes at most 3 status changes checked in code, submits each through the critical `update_task_status` with a caller idempotency key, waits for a person, and reports. Five tools only; never `create_task`; `executed` without a result is `unknown` and never retried; a standing grant stops all further writes | 2026-12-07 | Founder-approved plan (step B2), executed by Claude Code | OPS-AGENT-B2 | Show a durable agent that cannot double-act when killed at any point, on top of #579's retry-safe MCP calls | Pending, review by 2026-12-21 (CI green here; then the founder's go-ahead for a staging run with `gpt-oss-20b` and an agent key the founder issues) | PR for branch `feat/ops-agent-b2` | `.github/workflows/ops-agent.yml`: ruff, mypy strict, and 33 pytest cases against a throwaway Postgres, including a process kill at 4 points, each resumed with 1 approval request per proposal and at most 1 effect per task. Mutation check: a random key per call gives 3 approval requests for 2 proposals and fails | `workers/ops-agent/README.md` |

## MCP servers and skills from the marketplaces (2026-12-08)

| Decision | Date | Session/tool | Issue ID | Why | Outcome | Commit/PR | Verification | Closeout |
|---|---|---|---|---|---|---|---|---|
| Umbrella rule for every Triaxis repository: when a task needs an MCP server, connector or skill, use the MCPmarket connector or the Claude plugin marketplace first; build one by hand only when neither has a fit, and record the search. Marketplace items get the same review, secret-handling and approval gates as any dependency. The full rule lives once in this repository's `CLAUDE.md`; every other repository's `CLAUDE.md` carries a one-line pointer to it | 2026-12-08 | Founder decision ("Set umbrella rule for coding governance: Use MCP marketplace plugin whenever MCPs/skills required"; location: central doc plus pointers; marketplaces: both MCPmarket and the Claude plugin marketplace), written up by Claude Code | MCP-MARKETPLACE-FIRST | Hand-wired MCP servers and skills duplicate what the marketplaces already provide and bypass a reviewed source; one central rule keeps the repositories consistent | Pending, review by 2026-12-22 (closeouts that add an MCP server or skill after this date name the marketplace item or the search that found none) | PR for branch `claude/mcp-marketplace-rule`; pointers merged 2026-12-08 in 19 repositories, each a merged PR: axxess-triaxis/CopperNick-Vision#4, axxess-triaxis/GALL-e-LEO#4, axxess-triaxis/Linksmarty#4, axxess-triaxis/Omnidamus#21, axxess-triaxis/Picketty#4, axxess-triaxis/RepoWatch#7, axxess-triaxis/Roadslug#3, axxess-triaxis/STILL#23, axxess-triaxis/axxess-suite#13, axxess-triaxis/axxess-triaxis#30, axxess-triaxis/axxess-workflows#3, axxess-triaxis/callismatic#31, axxess-triaxis/general-reasoning-agent#2, axxess-triaxis/geoint-x#5, axxess-triaxis/pulsemesh#10, axxess-triaxis/repowatch-app#10, axxess-triaxis/triaxis-ventures#4, axxess-triaxis/Troubador#2, axxess-triaxis/asura#17 | Docs-only: the rule names no file or workflow that does not exist | `CLAUDE.md` "MCP and Skills from the Marketplaces -- Standing Rule" |
| Close the 2026-12-15 analytics report's gaps as small `gaps/*` PRs under a merge hold: nothing merges or deploys without the founder's yes, even when a PR meets Merge When Ready | 2026-12-16 | Founder (task brief and "Approve the plan"), executed by Claude Code | GAPS-2026-12-16 | Small reviewable PRs, each with its own tests; the founder keeps every merge decision | Pending, review by 2026-12-30 (how many of #661 to #675 merged, and any reverted) | #661 to #675 | Per-PR suite counts in the closeout | `GAP_CLOSURE_CLOSEOUT_2026_12_16.md` |
| `main` requires six status checks (Build, Lint, Type Check; CodeQL javascript-typescript; CodeQL java-kotlin; Secret Scan; dependency-review; pnpm Critical Vulnerability Gate) (existing decision, recorded from code) | 2026-12-16 | Claude Code, gap 9 | REC-1 | Provable from the repository; no ledger row existed (checked with grep) | Recorded 2026-12-16 from the ruleset; it caused the README activity failures (fixed in #661). `CLAUDE.md` still says "no required status checks" (founder question Q1) | this docs PR | Ruleset "Main Protection Ruleset" (id 18886281), updated 2026-12-10 12:24 UTC | `GAP_CLOSURE_RECOMMENDATIONS_2026_12_16.md` section 3 |
| New npm releases wait 7 days before install (`minimumReleaseAge: 10080`), with every exception explained inline (existing decision, recorded from code) | 2026-12-16 | Claude Code, gap 9 | REC-2 | Provable from the repository; no ledger row existed (checked with grep) | Recorded 2026-12-16; it shaped which patched versions #662 and #663 could use | this docs PR | `pnpm-workspace.yaml` line 28 | `GAP_CLOSURE_RECOMMENDATIONS_2026_12_16.md` section 3 |
| The NLP worker resolves Python packages only up to a fixed date (`exclude-newer`) (existing decision, recorded from code) | 2026-12-16 | Claude Code, gap 9 | REC-3 | Provable from the repository; no ledger row existed (checked with grep) | Recorded 2026-12-16; #664 picked the newest `transformers` before that date | this docs PR | `workers/nlp-classifier/pyproject.toml` `[tool.uv]` | `GAP_CLOSURE_RECOMMENDATIONS_2026_12_16.md` section 3 |
| The tenant isolation workflow is advisory (`continue-on-error`) for a rollout window, while the same files run in the required test step (existing decision, recorded from code) | 2026-12-16 | Claude Code, gap 9 | REC-4 | Provable from the repository; no ledger row existed (checked with grep) | Recorded 2026-12-16; #669 adds a guard test; when the window ends is founder question Q5 | this docs PR | `.github/workflows/security-isolation-tests.yml` lines 18 and 54 | `GAP_CLOSURE_RECOMMENDATIONS_2026_12_16.md` section 3 |
| SonarCloud runs as automatic analysis, not from CI (existing decision, recorded from code) | 2026-12-16 | Claude Code, gap 9 | REC-5 | Provable from the repository; no ledger row existed (checked with grep) | Recorded 2026-12-16; it is why coverage cannot show in SonarCloud (founder step: `SONAR_TOKEN` and CI analysis) | this docs PR | No `sonar-project.properties` or Sonar workflow in the repository | `GAP_CLOSURE_RECOMMENDATIONS_2026_12_16.md` section 3 |
| Named analytics events are off unless `NEXT_PUBLIC_ANALYTICS_PROVIDER` is set (existing decision, recorded from code) | 2026-12-16 | Claude Code, gap 9 | REC-6 | Provable from the repository; no ledger row existed (checked with grep) | Recorded 2026-12-16; one reason PostHog received nothing; #670 sets it in `render.yaml` | this docs PR | `src/services/analytics/providers.ts` | `GAP_CLOSURE_RECOMMENDATIONS_2026_12_16.md` section 3 |
| Session replay is disabled in code only in the native app; on the web it follows the PostHog project setting, masked (existing decision, recorded from code) | 2026-12-16 | Claude Code, gap 9 | REC-7 | Provable from the repository; no ledger row existed (checked with grep) | Recorded 2026-12-16; left unchanged by instruction | this docs PR | `src/services/analytics/PostHogSessionReplayInit.tsx` | `GAP_CLOSURE_RECOMMENDATIONS_2026_12_16.md` section 3 |
| Stack E2E refuses to run unless the site and bundle point at the staging Supabase project (existing decision, recorded from code) | 2026-12-16 | Claude Code, gap 9 | REC-8 | Provable from the repository; no ledger row existed (checked with grep) | Recorded 2026-12-16; kept unchanged; #668 only improves the failure message | this docs PR | `tests/stack/guard.ts` | `GAP_CLOSURE_RECOMMENDATIONS_2026_12_16.md` section 3 |
