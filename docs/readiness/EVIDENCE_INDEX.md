# Evidence Index

Governed by: `CLAUDE.md` (The Evidence Chain -- Standing Rule). Created 2026-08-20 in direct response
to Paxel Report #17's core recommendation: the program's governance rules already exist, but nothing
joins an issue across its lifecycle. This file is that join table.

**What this is not:** a retroactive reconstruction of the full ~891-commit history. Assigning issue IDs
to work that predates this file would mean inventing identifiers that were never actually tracked at the
time -- itself a violation of the Evidence Chain's "do not invent missing evidence" rule. This index is
seeded with entries this session can verify directly (exact commit/PR/test evidence) and is populated
**going forward** from here. Historical rows should be added only when a specific piece of prior work is
being actively revisited and its evidence can be reconstructed from real artifacts (commit hash, PR
number, existing closeout doc) -- not backfilled in bulk from memory or estimate.

## Row schema

| Issue ID | Title | Origin plan | Research artifact | Implementation commit(s) | PR | Test evidence | Deploy evidence | Closeout artifact | Final status |
|---|---|---|---|---|---|---|---|---|---|

- **Issue ID**: a stable identifier (`A-###` for founder-numbered actionables, or a short slug for
  work that never got an A-number, e.g. `INVITE-EMAIL-DIAG`).
- **Final status**: use the exact vocabulary in `docs/readiness/STATUS_TAXONOMY.md` -- not a free-text
  summary.
- Link related memories/decisions with the row's Issue ID from `docs/readiness/DECISION_OUTCOME_LEDGER.md`
  where applicable.

## Seeded entries (verified this session -- underlying events on 2026-08-17 for PRs #264/#265/#266; scaffold seeded 2026-08-20)

| Issue ID | Title | Origin plan | Research artifact | Implementation commit(s) | PR | Test evidence | Deploy evidence | Closeout artifact | Final status |
|---|---|---|---|---|---|---|---|---|---|
| PROD-ANALYTICS-REAL-DATA | Product Analytics: real Activation Funnel + Most Used Modules | `~/.claude/plans/squishy-sprouting-plum.md` (session plan, not repo-committed) | Live QA screenshot showing placeholder-data banner on `/admin/product-analytics` | `supabase/migrations/20260817130000_module_usage_events.sql`, `src/app/api/module-usage-events/route.ts`, `src/features/product-analytics/ProductAnalyticsSection.tsx` | [#264](https://github.com/axxess-triaxis/AXXESSTRIAXIS/pull/264) | `ProductAnalyticsSection.test.tsx` 13/13 passed; `module-usage-events/route.test.ts` 5/5 passed (18/18 combined, run locally) | Vercel production deploy confirmed via `vercel ls`/`vercel inspect`, live 307 redirect check on `landing.triaxisventures.com` and `investor.triaxisventures.com` | None filed as a separate doc -- covered by this row + PR #264 description | Deployed |
| RESEND-FORCE-REBUILD | Force fresh Vercel build to pick up updated `RESEND_API_KEY` / `AXXESS_INVITATION_EMAIL_FROM` | None (reactive fix, no separate plan doc) | Live QA screenshot: "Invitation created, but the email could not be sent." | Empty commit `e974976` on branch `chore/force-fresh-build-resend-env` | [#265](https://github.com/axxess-triaxis/AXXESSTRIAXIS/pull/265) | N/A (no code change; verification was live) | Fresh `deploymentId` confirmed via `vercel inspect`; live retest in Settings still showed the same Resend error -- fresh-build theory disproven, not confirmed fixed | None | Live verified (deploy succeeded); underlying bug **not** closed -- see next row |
| INVITE-EMAIL-DIAG | Temporary diagnostic log to resolve persistent "send.triaxisventures.com domain is not verified" error | None (reactive fix after RESEND-FORCE-REBUILD did not resolve the underlying bug) | This session's own elimination chain: env var confirmed empty via `vercel env pull` (4x), no hardcoded reference (`grep -rn "send.triaxisventures" src/` empty), no duplicate env entries (`vercel env ls`) | `916cc6b` (diagnostic log, #266) | [#266](https://github.com/axxess-triaxis/AXXESSTRIAXIS/pull/266) | `invitationEmail.test.ts` 4/4 passed | Merged via squash `6daa69f`; live `307` on both domains | Superseded by row below | Superseded by `INVITE-EMAIL-ROOT-CAUSE` |
| INVITE-EMAIL-ROOT-CAUSE | Root cause found and fixed: `AXXESS_INVITATION_EMAIL_FROM` was pointed at the never-verified `send.triaxisventures.com` subdomain | None (reactive fix, root cause read directly from the #266 diagnostic's live output) | Live `vercel logs` output after founder retried an invite: `[invitationEmail] DIAGNOSTIC resolved from-address: "AXXESS by Triaxis <notifications@send.triaxisventures.com>"`. Separately confirmed `vercel env pull`'s earlier "empty" reads were reading the Development environment by default, not Production -- `vercel env ls production` showed the var genuinely set 18 days prior. | `8fd89d0` (removes diagnostic log; env var removed via `vercel env rm AXXESS_INVITATION_EMAIL_FROM production`, confirmed via `vercel env ls production`) | [#269](https://github.com/axxess-triaxis/AXXESSTRIAXIS/pull/269) | `invitationEmail.test.ts` 4/4 passed post-removal | Merged via squash `27a3132`; deployment `triaxis-www-frontend-import-3ofc8xoe5` confirmed Ready via `vercel ls`; live `307` on both domains | None filed yet -- pending final live confirmation | Deployed, live; awaiting founder retry to confirm a real email is actually delivered (not yet Live verified per `docs/readiness/STATUS_TAXONOMY.md` -- deploy success alone does not prove delivery) |
| GOVERNANCE-EVIDENCE-SCAFFOLD | Evidence Index / Test Governance / Verification Ledger scaffold (this file and its siblings) | This governance request itself (verbatim founder message, 2026-08-20), citing Paxel's own recommendations | Paxel recommendation list (founder-pasted, not a repo file -- source is the chat transcript) | `d432d46` on `docs/paxel-evidence-governance-scaffold`, squash-merged as `5484984` on `main` | [#267](https://github.com/axxess-triaxis/AXXESSTRIAXIS/pull/267) | N/A (docs-only; no test suite applies) | Merged 2026-08-20 08:26 IST; docs-only, no app deployment triggered -- see `docs/readiness/CI_DEPLOYMENT_LEDGER.md` 2026-08-20 rows for the 2 non-blocking CI failures verified before merge | `docs/readiness/GOVERNANCE_EVIDENCE_SCAFFOLD_CLOSEOUT_2026_08_20.md` | Closed |
| PAXEL-GOVERNANCE-DOCS-ZIP | Founder-provided local ZIP containing AXXESS TRIaxis governance docs for Paxel / YC review | Founder message, 2026-08-20, providing the local Claude scratchpad ZIP path | Local `Get-Item` check confirmed the path exists on this machine: `paxel-governance-docs.zip`, 51,006 bytes, last modified 2026-08-20 12:46:22 local time | N/A (artifact pointer only; no code implementation) | N/A | N/A (docs-only pointer; archive contents not inspected) | N/A (not deploy-facing) | `docs/readiness/PAXEL_GOVERNANCE_DOCS_ARTIFACT_2026_08_20.md` | Researched |
| SENTRY-INSTRUMENTATION | Instrument Sentry error monitoring + tracing (Next.js, all 3 runtimes) | Founder's explicit request, 2026-08-20 | `docs/readiness/SENTRY_SETUP_2026_08_20.md` (why now, why PostHog isn't a substitute) | `3c2a7ce` (#272, initial instrumentation), `bcb3bd3` (#273, debug flag), `4337dbb` (#274, manual capture+flush diagnostic, later reverted -- test route removed) | [#272](https://github.com/axxess-triaxis/AXXESSTRIAXIS/pull/272), [#273](https://github.com/axxess-triaxis/AXXESSTRIAXIS/pull/273), [#274](https://github.com/axxess-triaxis/AXXESSTRIAXIS/pull/274) | `pnpm run typecheck`/`lint` PASS; local dev-server smoke test confirmed working end-to-end (Sentry tracer wrapping request, event landed in dashboard, founder-confirmed via Gmail notification) | All 3 PRs merged and deployed; production deployments confirmed Ready via `vercel ls` each time | `docs/readiness/SENTRY_SETUP_2026_08_20.md` ("Known gap" section) | Deployed; client-side capture + tracing Live verified, server-side error capture confirmed NOT reaching production (`Sentry.getClient()` returns no client in the Route Handler context despite DSN present) -- investigation deliberately parked per founder decision, not silently abandoned |
| PAXEL-REPORT-20 | Paxel behavioral analysis report #20 (50 sessions, 2026-08-24) -- second decision-closure and release-gate-discipline read since Report #14 | Founder ran `curl -fsSL https://paxel.ycombinator.com/upload.sh \| bash` and pasted the report content, 2026-08-25 | Report content pasted into chat, 2026-08-25; public result URL `https://paxel.ycombinator.com/results/ozujtpcm` (no login required, not access-controlled) | N/A (artifact-logging only; no code implementation) | N/A | N/A (docs-only; no test suite applies) | N/A (not deploy-facing) | `docs/readiness/PAXEL_REPORT_20_BEHAVIORAL_ANALYSIS_2026_08_25.md` | Researched |
| BETA-DEMO-FEEDBACK-SUBMISSIONS | Beta (`landing.triaxisventures.com`) and Demo (`investor.triaxisventures.com`) submitted to 3 external testing/critique platforms -- CanaryLaunch, ReviewLab, Feedbackqueue.dev | Founder message, 2026-08-25, reporting the submissions | N/A (founder-stated; platforms/submissions not independently researched or confirmed this session) | N/A (artifact-logging only; no code implementation) | N/A | N/A (docs-only; no test suite applies) | N/A (not deploy-facing) | `docs/readiness/BETA_DEMO_EXTERNAL_FEEDBACK_SUBMISSIONS_2026_08_25.md` | Researched |
| GOVERNANCE-AUDITS-353-365 | Three point-in-time governance audits of merged PRs #353-#365: HITL decision visibility, plan-before-ship, diff size vs claimed change | None (session-generated audits, 2026-09-26/27; left untracked in `docs/findings/` and committed 2026-10-22 on founder approval) | `docs/readiness/HITL_AUDIT_PRS_353_365_2026_09_27.md`, `docs/readiness/PLAN_BEFORE_SHIP_AUDIT_PRS_353_365_2026_09_26.md`, `docs/readiness/SPAGHETTI_DIFF_SIZE_AUDIT_PRS_353_365_2026_09_26.md` (local git history + `docs/` only; GitHub API not used) | Branch `docs/governance-audits-2026-09` | Pending | N/A (docs-only; no test suite applies) | N/A (not deploy-facing) | The three audit files themselves | Researched |
| ACCESS-AUDIT-INTEGRITY | Make access follow one source, limit `Super Admin` grants, make the audit log reliable | Approved plan-mode plan, `~/.claude/plans/transient-drifting-wilkinson.md` | `docs/readiness/STACK_PERSONA_ORCHESTRATION_AUDIT_2026_11_05.md` | `590e976`, branch `fix/access-and-audit-integrity` | #456 | Vitest 1890/1890 before merging `main`, full run on merged code left to CI, Playwright 6/6, API round 54/54, `verify-access-integrity.mjs` 44/44, local only | N/A, not deployed | `docs/readiness/ACCESS_AND_AUDIT_INTEGRITY_CLOSEOUT_2026_11_06.md` | Code complete |
| API-ROLE-CHECKS | Make "Access restricted" true at the API and the database | Approved plan-mode plan, `~/.claude/plans/transient-drifting-wilkinson.md` | `docs/readiness/STACK_PERSONA_ORCHESTRATION_AUDIT_2026_11_05.md` | `c68f63c`, `954271e`, branch `fix/api-role-checks` | #457, draft, stacked on #456 | Vitest 2033/2033, Playwright `auth`, `user-admin`, `audit-logs` 6/6 and gate specs, round 163/163, `verify-access-integrity.mjs` 105/105, local only | N/A, not deployed | `docs/readiness/API_ROLE_CHECKS_CLOSEOUT_2026_11_06.md` | Code complete |

## How to add a row

1. Assign or reuse an Issue ID.
2. Fill every column with a real, checkable reference -- a file path, a commit SHA (short or full), a
   PR number, an exact test command and result, a deployment ID, or `docs/readiness/STATUS_TAXONOMY.md`
   status.
3. If a column has no real evidence yet, write `Pending` or `N/A` -- never leave it blank (blank reads
   as "forgot to check," `Pending` reads as "known gap").
4. Cross-link: if the row involved a scope/architecture call, add the matching row in
   `docs/readiness/DECISION_OUTCOME_LEDGER.md` and reference it back here.

## Lead sourcing v2 (2026-11-19)

| Issue ID | Title | Origin plan | Research artifact | Implementation commit(s) | PR | Test evidence | Deploy evidence | Closeout artifact | Final status |
|---|---|---|---|---|---|---|---|---|---|
| LEAD-SOURCING-V2 | Automatic discovery on schedules, auto-import | Approved plan-mode plan, `~/.claude/plans/i-need-to-log-eager-donut.md` | Bedrock and AgentCore research in the plan; staging runs `1c8c5775`, `1f823eb2`, `09a9ad4f` | `23b3c2b2`, `bfe64637`, `368cb82e` and the PR stack | #535, #536, #538, #539, #540 (merge `afd0c898`) | 2373 tests; 24 of 24 PR checks incl. Playwright | Vercel prod serving `afd0c898` (tick route 401 at 12:06 UTC); `axxess-lead-sourcing-prod` updated, 12:12 UTC tick clean | `LEAD_SOURCING_V2_PRODUCTION_CLOSEOUT_2026_11_19.md` | Shipped; first production schedule pending |

## LangSmith tracing (2026-11-25)

| Issue ID | Title | Origin plan | Research artifact | Implementation commit(s) | PR | Test evidence | Deploy evidence | Closeout artifact | Final status |
|---|---|---|---|---|---|---|---|---|---|
| LANGSMITH-TRACING | LangSmith tracing for the app's AI, developer machine only | Approved plan-mode plan, 2026-11-25 | The plan's Context section | `a6474ebf` | #584 | 2714 passed, 1 skipped (forks pool); 225 in the touched folders on final code | Run 45641421107: landing on attempt 1, investor and lite on attempt 2 | `docs/readiness/LANGSMITH_TRACING_CLOSEOUT_2026_11_25.md` | Live verified on landing, investor and lite |
| VITEST-EXIT-139 | Full suite can exit 139 after every test passes (threads pool) | None | `CHUNKED_DOCUMENT_UPLOAD_ARCHITECTURE_CLOSEOUT_2026_07_31.md:117` | None | None | Forks pool exits 0 | Not applicable | Recorded in `docs/readiness/LANGSMITH_TRACING_CLOSEOUT_2026_11_25.md`, owner Claude Code | Researched |

## Vector search benchmark (2026-11-27)

| Issue ID | Title | Origin plan | Research artifact | Implementation commit(s) | PR | Test evidence | Deploy evidence | Closeout artifact | Final status |
|---|---|---|---|---|---|---|---|---|---|
| RAGBENCH | pgvector filtered search at scale; private MongoDB comparison | `RAG_VECTOR_BENCHMARK_PLAN_2026_11_25.md` | plan, licence reading | `1171d3a0`, `c5bca5ab` | #585 | 21 unit tests; CI run 45867443226 | none: nothing deployed changes | `RAG_VECTOR_BENCHMARK_CLOSEOUT_2026_11_25.md` | Partial: pgvector measured, MongoDB not run, RAG gate failing (RAGBENCH-1) |

## Gap closure from the 2026-12-15 analytics report (2026-12-16)

| Issue ID | Title | Origin plan | Research artifact | Implementation commit(s) | PR | Test evidence | Deploy evidence | Closeout artifact | Final status |
|---|---|---|---|---|---|---|---|---|---|
| GAPS-2026-12-16 | Dependencies, red workflows, SonarCloud, coverage, gates, analytics, hotspots, stack overlap, decisions | `GAP_CLOSURE_PLAN_2026_12_16.md` | same (re-verification table); `SONARCLOUD_FINDINGS_REVIEW_2026_12_16.md` | PR heads listed in the closeout | #661 to #675, #640, #676 | Full `CLAUDE.md` suite per PR; baseline 437 + 1 files, 3055 + 2 tests; per-PR counts in the closeout | none: merged 2026-12-16, Deploy Production blocked by Vercel; `main` CI green on each merge commit | `GAP_CLOSURE_CLOSEOUT_2026_12_16.md`, `GAP_CLOSURE_RECOMMENDATIONS_2026_12_16.md` | Merged, not deployed |
