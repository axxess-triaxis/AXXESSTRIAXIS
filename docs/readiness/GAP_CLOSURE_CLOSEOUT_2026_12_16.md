---
issue_id: GAPS-2026-12-16
artifact_type: closeout
origin_plan: docs/readiness/GAP_CLOSURE_PLAN_2026_12_16.md
research: docs/readiness/GAP_CLOSURE_PLAN_2026_12_16.md (re-verification table)
prs: [640, 661, 662, 663, 664, 665, 666, 667, 668, 669, 670, 671, 672, 673, 674, 675, 676]
tests:
  baseline_main: "437 files passed + 1 skipped; 3055 tests passed + 2 skipped"
status: Merged 2026-12-16 (founder-approved, in order; no deploy possible)
remaining_risk: "see Remaining risk"
---

# Gap Closure Closeout, 2026-12-16

Governed by: `CLAUDE.md` (evidence chain, regression test first, plan first). Origin: a private coding analytics
report the founder had made on 2026-12-15. The report stays off this public repository; every gap was
re-measured against `main` at `55715298` before any change (`GAP_CLOSURE_PLAN_2026_12_16.md`), and the founder
approved the plan in this session ("Approve the plan").

**Merge hold, then founder-approved merges.** The series was built under a hold: nothing merged, and auto-merge
stayed off. The founder then approved merging it in order; the record is in "Merge record" below. No deploy,
hosted migration, secret, DNS, console, repository-setting or branch-rule change was made.

## Per-gap status

| # | Gap | Status | Evidence | PR | Test result | What remains |
|---|---|---|---|---|---|---|
| 1 | Dependencies: runtime | Merged | `pnpm audit --prod`: `main` 3 high, 3 moderate, 2 low; branch 0 high, 2 moderate, 2 low. A `posthog-js`/`posthog-node` override held `dompurify` back (the likely reason the Dependabot security run 49381185335 could not open a PR); lifted. `ws` overrides added | #662 | full suite PASS (437 + 1 files, 3055 + 2 tests); Playwright 35 passed, 34 skipped (seeded sign-in) | The two moderate and two low are dev-only paths, below |
| 1 | Dependencies: dev tooling | Merged | Overrides for `minimatch`, `node-forge`, `terser`, `semver` and `tar` (to 7.5.24, the newest 7.x); full `pnpm audit` after #662 + #663: 22 high, 4 moderate, 0 low | #663 (stacked on #662) | full suite PASS, same counts as `main` | `tar` (21 high, 1 moderate) is fixed only in 8.x, an API rewrite every consumer pins to ^7; `css-what` (3 moderate) 8.x is ESM-only and `@capacitor/assets` pins the chain; `zod` 3.22.4 (1 high) has no 3.x fix and comes only through the `vercel` CLI. All dev-only. Decision: remove the `vercel` CLI with the deploy move (recommendations section 2) |
| 1 | Dependencies: NLP worker `transformers` | Merged | `uv.lock`: `transformers` 4.57.6 to 5.24.1, `huggingface-hub` 0.36.2 to 1.33.0 (cap raised to `<2`), `tokenizers` 0.23.3. One alert (267) has no listed patched version: exposure assessed in the PR rather than claimed fixed (nothing in the worker is deployed; `transformers` is used only by the CI `v2` job, which loads one pinned model revision). Whether 5.24.1 covers alert 267 needs re-reading after merge | #664 | worker pytest 47 passed + 1 skipped; ruff, mypy, `uv lock --check` clean. CI v2 job fails the model gate exactly as on `main` (below) | Founder: decide whether the v2 accuracy gate stays red (pre-existing) |
| 2a | `README activity` red | Merged | Root cause confirmed: run 49153022108, "the base branch policy prohibits the merge". Ruleset 18886281 (updated 2026-12-10) requires six checks; the job started only `ci.yml` on its PR. Fix also starts `security.yml` (new `workflow_dispatch`) and waits for both | #661 | Regression test `scripts/readme-activity-workflow.test.mjs` failed on `main` (1 failed, 1 passed), passes; full suite PASS (438 + 1, 3058 + 2) | Bot PR #660 (opened since) will merge on the next run once #661 is in |
| 2b | `Stack E2E (staging)` red | Merged (diagnostics), cause **not confirmed** | Fails since 2026-11-30 (runs 46348509625, 47743934119, 49207616402), last green 45755553018 on 2026-11-26; the refusal means no script on staging `/auth` names the staging Supabase project. The staging host is unreachable from this session. The guard is unchanged | #668 | full suite PASS (438 + 1, 3060 + 2); strict `tsc` on the new files exit 0 | The next scheduled run will print what the site served (status, host, script count). Likely the Vercel block page; confirm from that run |
| 2c | `Deploy Production` targets blocked Vercel | Recommendation only | `GAP_CLOSURE_RECOMMENDATIONS_2026_12_16.md` section 1: options A to D; B (Render production services, Supabase kept) recommended | none, by instruction | n/a | Founder decision Q6 |
| 3 | SonarCloud: bugs and script findings | Merged | All 50 open findings read from the public API and recorded in `SONARCLOUD_FINDINGS_REVIEW_2026_12_16.md`. Fixed: the critical throw-in-`finally` bug in `scripts/faro-sourcemaps.mjs`, the self-comparing Python assertion, both log-injection findings, the request-forgery finding | #665 | Characterisation test for the `finally` change; 7 new URL tests; full suite PASS (437 + 1, 3063 + 2), re-run after the dedupe commit `e971c545`: same | Findings marked safe in the review need marking in the SonarCloud console (founder or a token) |
| 3 | SonarCloud: `nlp-classifier.yml` (27 findings) | Merged | Locked, wheels-only installs (`uv sync --frozen --no-build --no-install-project`) and `uv run --frozen --no-build --no-sync`. CI v2 job produced **exactly** `main`'s numbers (run 48021366132), so the change is neutral | #666 (merge after #640, same file) | actionlint clean; worker checks via the new flags 47 passed + 1 skipped | Same v2 gate note as #664 |
| 3 | SonarCloud: other findings | Recorded, not changed | Gradle lock files, Android backup flag, a mobile build permission, an e2e password fallback, PATH hotspots: see the review doc | none | n/a | Founder decisions in the batch below |
| 4 | Coverage published in CI | Merged | New report-only `coverage.yml`: job summary table and a `coverage` artifact (lcov). `main` coverage: statements 61.36% (12719/20727), branches 55.62%, functions 52.47%, lines 63.13%. The old branch `chore/coverage-reporting-and-doc-fix` shares only the repository's first commit (`ca970d22`, 2026-07-02) with `main`: its other 217 commits are a separate copy of the July history, re-rooted after PR #133 merged its coverage change on 2026-07-20. Its files match `main` at #133's merge (`e5f8dcc0`) except four beta-feedback PDF/zip files that are on `main` only, so it holds nothing `main` lacks. (Corrected 2026-12-17: an earlier version said it shared no history; that came from this session's shallow clone, not GitHub's comparison.) It was not reused | #667 | 3 tests in `scripts/coverage-summary.test.mjs`; the path-argument regression test failed on the old script (1 failed, 2 passed); actionlint clean; full suite PASS (438 + 1, 3058 + 2) | SonarCloud shows coverage only under CI-based analysis (needs `SONAR_TOKEN`, and automatic analysis turned off: founder steps) |
| 5 | Playwright and Pilot gate failures | Researched; no code change needed | Of the last 100 PR runs: 35 Playwright and 34 Pilot failures. 31 and 30 were one break (`@sentry/nextjs` 11 dropped `withSentryConfig`), fixed on `main` by `b82fa1a`; 4 were zero-job runs on README bot PRs. No flaky test found | none | Playwright on #662: 35 passed, 34 skipped | Recommend making both required after 14 days green on `main` (founder: ruleset change) |
| 5 | Tenant isolation runs in the required check | Merged | `vitest list`: all six files inside the 438 that `pnpm run test` runs (required `Build, Lint, Type Check`); advisory job 39 of the last 40 runs passed | #669 | 9 guard tests; mutation check (excluding `src/security/**`) gave 1 failed, 8 passed; full suite PASS (438 + 1, 3064 + 2) | Q5: end the advisory window |
| 6 | Analytics | Merged (code side); console side not verified | Personal data: sign-up used the **email as the PostHog distinct id**, login sent it as a person property, both fixed. Named events are off unless `NEXT_PUBLIC_ANALYTICS_PROVIDER` is set: `render.yaml` now sets `auto`. Five activation steps defined in `src/services/analytics/activation.ts` (4 events plus a retention query); `docs/ANALYTICS_ACTIVATION.md` | #670 | Regression tests for sign-up, login, provision and OAuth callback each failed on `main`; 24 files, 117 tests in the area; full suite PASS (441 + 1, 3071 + 2) | Founder: confirm the key and set the provider on the production target; delete persons created with an email id; Mixpanel removal; opt-in question (Q4). Session recording untouched |
| 7 | `KnowledgeHubSection` (no tests) | Merged | 6 characterisation render tests first, then pure helpers to `knowledgeHubHelpers.ts` (9 unit tests); 869 to 767 lines | #671 | full suite PASS (439 + 1, 3070 + 2) | none |
| 7 | `parseScheduleInput` | Merged | Golden file of 17 create and update cases recorded on `main`, then an ordered table of field parsers | #672 | golden tests pass before and after; full suite PASS (438 + 1, 3073 + 2) | none |
| 7 | `buildDashboardSnapshot` | Merged | Golden file: 6 inputs × 30 tiles, clock frozen; then 12 builders, one per data source, in the old order | #673 | golden tests pass before and after; full suite PASS (438 + 1, 3062 + 2) | none |
| 7 | `DashboardSection` | Merged | Existing 20 render tests as the net; data loading to `useDashboardProjects.ts`, export payload to `executiveBriefing.ts`; 696 to 611 lines | #674 | 20 render tests unchanged and passing; 7 new; full suite PASS (439 + 1, 3062 + 2) | none |
| 7 | `TasksSection` | Merged | 5 Notes-tab characterisation tests first, then `RemindersPanel.tsx` and `NotesPanel.tsx` split out; 926 to 529 lines | #675 (stacked on #670) | full suite PASS (442 + 1, 3076 + 2) | none |
| 7 | `IntegrationsSection`, `AIWorkspaceSection` "no tests" | Report wrong | `IntegrationsSection.test.ts` and `AIWorkspaceSection.test.ts` exist on `main` | none | n/a | none |
| 7 | Duplication in `supabaseEnterpriseRepositories.ts` (45.2%) and `toolRegistry.ts` (59.9%) | **Not reproduced** | SonarCloud measures on 2026-12-16: 0.7% (12 lines, 1 block) and 3.6% (36 lines, 3 blocks); jscpd (50 tokens): 6.0% for `toolRegistry.ts`. No refactor justified | none | n/a | none |
| 8 | Stack overlap | Recommendation only | MUI and Emotion installed with 0 imports, Radix in 31 files; Vercel packages wired in; review bots: only SonarCloud reviewed this series | none, by instruction | n/a | Q2, Q3 and the removals in the batch |
| 9 | Unrecorded decisions | Recorded where provable | 8 decisions (REC-1 to REC-8) added to `DECISION_OUTCOME_LEDGER.md` with evidence; the rest are questions Q1 to Q6 in the recommendations doc | this PR | docs only | Founder answers Q1 to Q6 |

## Merge record (2026-12-16)

The founder approved the merges in this conversation ("Merge in order", then "Merge 640 and 666 too", "Merge 673
and 674 too", "Merge 676 when the others are done"). This lifted the merge hold for this series only. Auto-merge
was not turned on. Every merge used a merge commit at a head whose check runs had all completed with no failure
except the allowed pre-existing v2 job, and that head contained the `main` of the time.

| Order | PR | Head merged | Merge commit | Merged (UTC) | Merged by | `main` CI on the merge commit |
|---|---|---|---|---|---|---|
| 1 | #661 | `e364cc9d` | `e8ef9351` | 08:30 | this session | green except Deploy Production |
| 2 | #669 | `ce307a56` | `51d6407c` | 08:41 | this session | green except Deploy Production |
| 3 | #668 | `cf202448` | `4f7b13ff` | 08:46 | this session | green except Deploy Production |
| 4 | #665 | `9ae46d57` | `7b7f8362` | 09:18 | this session | green except Deploy Production |
| 5 | #667 | `8e0ac67a` | `c0ed09bd` | 10:06 | this session | green except Deploy Production, NLP v2 job (pre-existing), Dependabot runs |
| 6 | #662 | `ec35d4da` | `ab9a293d` | 10:13 | this session | green except Deploy Production, Dependabot runs |
| 7 | #663 | `5d0bf18a` | `3971d172` | 10:20 | this session | green except Deploy Production, Dependabot runs |
| 8 | #664 | `cb5356b2` | `a1811f13` | 10:47 | this session | green except Deploy Production, NLP v2 job (pre-existing) |
| 9 | #670 | `694c7a92` | `fa903cc1` | 11:24 | outside this session | green except Deploy Production |
| 10 | #675 | `5c9bcbde` | `127bd34f` | 11:41 | outside this session | green except Deploy Production |
| 11 | #671 | `1305def6` | `9fa5d4e5` | 11:48 | outside this session | green except Deploy Production |
| 12 | #672 | `c87f17a2` | `1b7320b0` | 11:55 | outside this session | green except Deploy Production |
| 13 | #640 | `8e963f09` | `dd3593c4` | 12:02 | this session | green except Deploy Production |
| 14 | #666 | `e5f7bd22` | `0c913776` | 12:09 | this session | green except Deploy Production; NLP Classifier green |
| 15 | #673 | `e5f205be` | `81bb73d1` | 12:20 | this session | green except Deploy Production |
| 16 | #674 | `db5d65cb` | `105400ca` | 12:27 | this session | green except Deploy Production |

Notes:
- "Outside this session": #670, #675, #671 and #672 were merged through the same GitHub account while this
  session's merge script was waiting on their CI. No process in this session's container merged them (checked
  with `ps`; the script logged a skip or stop, not a merge), and no workflow run did. The API cannot tell which
  person or session used the account. Each was merged at a head whose checks had all passed.
- #640 was another session's draft with its own hold ("Do not merge without the founder's explicit yes"). The
  founder gave that yes ("Merge 640 and 666 too"). It was marked ready and merged through the API at its own head;
  nothing was pushed to its branch. A trial merge with `main` was clean first. It makes the hour-long v2 job
  manual-only, so from `0c913776` on the NLP Classifier workflow is green on `main`.
- Deploy Production fails on every `main` push: "Your Team exceeded our fair use limits and has been blocked"
  (Vercel, since 2026-11-30). No live check was possible (`CLAUDE.md` Cloud-Only item 4); `main` CI green on
  each merge commit stood in for it. The Vercel commit statuses on PRs fail with "Account is blocked." for the
  same reason.
- The "Dependabot runs" are GitHub's own `npm_and_yarn in /. for css-what / semver` security-update runs, which
  were already failing before this series.
- Dependabot alerts after the merges: GitHub's push banner on 2026-12-16 (at `dd3593c4`) read 21 (17 high,
  4 moderate), down from 33 (25 high, 6 moderate, 2 low). Not re-countable here (the alerts API returns 403).
- #661's fix is confirmed only when the next scheduled `README activity` run merges its bot PR (#660 is open).
  It was not triggered by hand, because that run merges a PR on its own.

## Follow-up record (2026-12-16 to 2026-12-22)

Later requests in the same session, each merged only on the founder's yes for that PR, with a merge commit at the
checked head. All PRs below were opened and merged from the founder's GitHub account, so "merged by" cannot tell
sessions apart; the "Session" column says which ones this session built.

| PR | What | Head merged | Merge commit | Merged (UTC) | Session | Checks and `main` CI |
|---|---|---|---|---|---|---|
| #677 | `CLAUDE.md`: the six required checks; PR #615 merged | `e8bc6d90` | `e5dca7c2` | 12-16 14:49 | this | all checks passed; `main` green except Deploy Production |
| #678 | Remove MUI and Emotion (4 packages, 41 lockfile packages) | `a69872cb` | `5534d107` | 12-17 06:57 | this | full suite: 3,151 passed, 2 skipped; `main` then red on Security Gates (below) |
| #680 | Vite 8.3.5 to 8.3.7 (critical GHSA-p4f5-76q4-ffq7) | `6e59257f` | `6b625220` | 12-17 07:16 | this | critical audit clean; `main` green again except Deploy Production |
| #681 | Remove `@vercel/analytics` and `@vercel/speed-insights`; the `vercel` CLI stays | `1de922fa` | `5043ad59` | 12-17 07:35 | this | full suite 3,151 passed; Playwright 9 passed, 60 skipped (same as `main`) |
| #682 | Correct this closeout's note on `chore/coverage-reporting-and-doc-fix` | `021dbed0` | `73c70629` | 12-17 08:44 | this | docs only; `main` green except Deploy Production |
| #683 | `CLAUDE.md` rule "Product Analytics: PostHog Only" | `5b638210` | `81c8b039` | 12-17 17:17 | this | docs only; `main` green except Deploy Production |
| #685 | Remove Mixpanel code (package, providers, query-health tile, env, CSP, privacy page) | `13bef1e8` | `8e6f34f5` | 12-18 00:29 | this | see below |
| #686 | SonarCloud NLP findings and Supabase drift | `39098a29` | `e281bed2` | 12-21 20:15 | another | not checked by this session |
| #702 | Review fixes for #603 and #626 | `c9600c96` | `1a57c702` | 12-21 21:34 | another | not checked by this session |
| #703 | `@capacitor/core` aligned with the native packages | `8793c9f8` | `3ade1296` | 12-21 20:41 | another | not checked by this session |
| #704 | NLP CLI path sanitising for SonarCloud | `1ac9da11` | `29741ea9` | 12-21 20:25 | another | not checked by this session |
| #705 | `plist` override to 5.1.3 | `cbda0e36` | `4cbba0c6` | 12-21 21:15 | another | not checked by this session |
| #706 | Record the decision to keep the Mixpanel project | `fa8d4c3f` | `a0657d82` | 12-22 11:29 | this | docs only; `main` green except Deploy Production |
| #707 | NLP worker: `transformers` 5.27.1, `huggingface-hub` 2.7.0 | `cb574484` | `5c1f4452` | 12-22 13:01 | this | see below |

Not merged in this range: #679 (Dependabot's Vite bump, closed on the founder's instruction, replaced by #680:
its install failed the 7-day release-age rule); #687 (README activity bot PR, closed by the bot); #688 to #701
(Dependabot and README bot PRs, open, not reviewed by this session).

Notes:

- **#678 and #680.** Right after #678 merged, Security Gates failed on `main` with a new critical Vite advisory
  (affects 8.3.0 to 8.3.6). `main` already had Vite 8.3.5 before #678 and #678's head had passed the same gate, so
  reverting #678 would not have fixed it; #680 did. For #680 alone the merge script was told to ignore that one
  known Security Gates failure on `main`.
- **#685, gate bypass.** SonarCloud's quality gate failed on "Duplication on New Code" (3.8%, limit 3%). The three
  counted lines are one-word deletions of "Mixpanel" inside blocks SonarCloud already counted as duplicated on
  `main` (`src/app/privacy/page.tsx`, `src/features/beta-readiness/betaReadinessSnapshot.ts`,
  `src/app/api/admin/pilot-portfolio/route.test.ts`). The five Production Gate Bypass items were stated before the
  merge, the founder said yes, and the record is a comment on #685. Post-merge check: `main` green except Deploy
  Production, and `git grep -i mixpanel` outside `docs/` returns only comments, the `CLAUDE.md` rule and negative
  tests. Branch suite: 3,148 passed, 2 skipped (3 fewer than `main`: 11 Mixpanel tests removed, 3 rewritten, 5 new;
  the 5 new tests failed on the old code); Playwright 9 passed, 60 skipped.
- **#707.** Dependabot's security runs for `transformers` failed three times on 2026-12-22 because the worker's
  `exclude-newer` (2026-11-30) hid the fix (5.25.0, published 2026-12-01). The cutoff moved to 2026-12-15 (still 7
  days old). Worker checks: ruff, mypy clean; pytest 53 passed, 1 skipped (TS parity, needs CI output). The manual
  `v2` run 51049903148 passed fetch, fine-tune, export and scoring, and its gate missed the same 4 targets as run
  47834044849 (2026-12-07), so the upgrade runs end to end; the test split was already burned, so those scores
  are not new evidence. Not done: the `huggingface-hub` 2.x release notes (a major version) could not be read,
  because this session has no access to that repository. `main` on `ccf904a6` (which includes #707): all
  workflows green except Deploy Production; Dependabot's next NLP worker run passed.
- **Merge script.** Its allow-list now also skips Dependabot's own `uv in /workers/nlp-classifier for ...` runs,
  as it already did for `npm_and_yarn` runs; `CLAUDE.md` Merge When Ready now excludes "Dependabot Updates" jobs.
- No deploy, hosted migration, secret, DNS, console, repository-setting or branch-rule change was made. Branch
  deletion is still refused by this session's GitHub proxy.

## Recommended merge order

Each needs the founder's yes. Merge one at a time, re-checking that each PR's checks are green on a head that
contains the current `main`.

1. **#661** README activity (CI only; unblocks the README bot PRs).
2. **#669** tenant isolation guard (test only).
3. **#668** Stack E2E diagnostics (test only).
4. **#665** SonarCloud script fixes.
5. **#667** coverage workflow.
6. **#662** runtime dependencies, then **#663** dev dependencies (stacked on #662).
7. **#664** `transformers` 5 (NLP worker).
8. **#640** (another session's PR) and then **#666** (both edit `nlp-classifier.yml`).
9. **#670** analytics, then **#675** `TasksSection` (stacked on #670).
10. **#671**, **#672**, **#673**, **#674** (independent hotspot refactors, any order).
11. This docs PR last, so its PR table matches what merged.

## Closeout Evidence

Issue ID: GAPS-2026-12-16
Title: Close the code, CI, testing and documentation gaps from the 2026-12-15 analytics report
Origin plan: `docs/readiness/GAP_CLOSURE_PLAN_2026_12_16.md`
Research artifact: same file (re-verification table); `docs/readiness/SONARCLOUD_FINDINGS_REVIEW_2026_12_16.md` (#665)
Implementation commit(s): PR heads on 2026-12-16: #661 `e364cc9d`, #662 `30f6b6d5`, #663 `f211f117`,
#664 `6eb4b125`, #665 `e971c545`, #666 `49a69415`, #667 `e6696321`, #668 `4bc9b3b0`, #669 `c0ee1d59`,
#670 `84917e64`, #671 `f2dfde82`, #672 `479d6f7f`, #673 `d9bc6859`, #674 `266c202b`, #675 `10b88bb8`
PR: #661 to #675, plus this docs PR
Branch: `gaps/*` per PR; this PR `docs/gaps-closeout-2026-12-16`
Files changed: see each PR; this PR adds `GAP_CLOSURE_PLAN_2026_12_16.md`, `GAP_CLOSURE_RECOMMENDATIONS_2026_12_16.md`,
this file, and rows in `ACTIONABLES_READINESS_MATRIX.md`, `EVIDENCE_INDEX.md`, `DECISION_OUTCOME_LEDGER.md`

Verification commands (the `CLAUDE.md` suite, run in this cloud session per PR):
- `pnpm run typecheck`
- `pnpm --dir apps/mobile run typecheck`
- `pnpm run lint`
- `pnpm run test`
- `pnpm run build`
- `pnpm run supabase:verify`
- Playwright with a session-only config pointing at `/opt/pw-browsers/chromium` (not committed)

Verification result (raw summary lines):
- Baseline `main` `55715298`: typecheck exit 0; mobile typecheck exit 0; lint exit 0; `Test Files 437 passed | 1 skipped (438)`, `Tests 3055 passed | 2 skipped (3057)`; build exit 0; `supabase:verify` exit 0 (131/131 tables under RLS, 1 known permissive-predicate warning)
- Per PR: in the table above. Every PR: typecheck, mobile typecheck, lint, build and `supabase:verify` exit 0.
- The two skipped tests, on `main` and every branch: the LangSmith live test (no key in this session) and one Windows-only test in the script-safety suite.
- Playwright (#662): 35 passed, 34 skipped; the skips are the seeded-sign-in specs, skipped the same way on `main`.

CI on the PRs (2026-12-16, check runs on each head):
- Green except as listed here.
- `v2 - train A and B, select on validation, score frozen v2 test, gate` fails on #664 and #666. Pre-existing: `main`'s own push run 48021366132 fails the same six targets (for example "en: restricted recall 0.9167 < 0.95"), and #666 reproduced `main`'s numbers exactly. This is the experiment's accuracy result, not a build break. #640, another session's PR, records these v2 results.
- SonarCloud PR gate on #665 (new duplicated lines 14.7% > 3%), #667 (S8707, a path taken from a command-line argument) and #675 (new duplicated lines 4.9% > 3%, a copied test mock block): fixed in follow-up commits `e971c545`, `e6696321` and `10b88bb8`. #665 and #667 then passed the gate; #675's re-run then passed (merged head `5c9bcbde`: 17 checks passed, 4 skipped, 1 neutral).

Deploy evidence: none. All 16 PRs merged (see Merge record); nothing deployed, because Deploy Production fails on every `main` push (Vercel blocked since 2026-11-30). No live check was possible; `main` CI green on each merge commit stood in for it.

Acceptance criteria (as stated before the work began, plan "Acceptance criteria"):
1. Every gap fixed in an open tested PR or listed with its blocker and decision: met, per the table.
2. Baseline and per-PR results with exact counts: met.
3. No merge, deploy, migration, secret, DNS, console, setting or branch-rule change: met while the hold applied; merges then made only on the founder's explicit yes. No deploy or other change listed.
4. Closeout with per-gap table and matrix, evidence-index and ledger rows: this PR.

Regression tests:
- #661 `scripts/readme-activity-workflow.test.mjs` failed on `main`.
- #670: the sign-up, login, provision and OAuth-callback analytics tests each failed on `main`.
- #667: the path-argument test failed on the old script.
- #665: a characterisation test for the `finally` change, plus URL tests.
- #669: mutation-checked.
- Hotspot PRs: characterisation or golden tests written and passing before each refactor.

Errors hit this session:
- Error: the Dependabot alerts API and the branch protection API returned 403.
  Resolution: the ruleset was read through `rulesets/18886281`; the alert count (33: 25 high, 6 moderate, 2 low) comes from GitHub's push banner. Not re-countable from this session.
- Error: network policy blocked `sonarcloud.io` and the PyTorch download hosts.
  Resolution: added to this cloud environment's allowed hosts with the founder's approval card. The staging host stays unreachable (2b).
- Error: Playwright's bundled browser build was missing.
  Resolution: a session-only config uses `/opt/pw-browsers/chromium`; 35 passed, 34 skipped.
- Error: lint failed twice for session-only reasons.
  Resolution: a default export in the session config was fixed, and a `.venv` under the worker was removed and re-run clean. ESLint does not ignore `**/.venv`: follow-up GAPS-F1, owner Claude Code (next session).
- Error: `next dev` rewrote `AGENTS.md` and `next-env.d.ts`.
  Resolution: reverted every time, never committed.
- Error: the NLP v2 gate fails on #664 and #666.
  Resolution: shown pre-existing on `main` (run 48021366132). Recorded, owner founder (decide the gate).
- Error: SonarCloud gate on #665, #667 and #675.
  Resolution: fixed (commits above); full suite re-run PASS on all three heads.

Decision outcomes:
- Decision: keep PostHog, remove Mixpanel (recommendation; adopted by the founder 2026-12-17 as a `CLAUDE.md` standing rule, ledger ANALYTICS-POSTHOG-ONLY; code removal is its own PR).
  Outcome: Pending, review by 2026-12-30.
- Decision: Deploy Production option B (recommendation).
  Outcome: Pending, review by 2026-12-30.
- Decision: REC-1 to REC-8 recorded as existing decisions.
  Outcome: recorded in the ledger with evidence; outcomes follow their own reviews.

Approval load:
- Approvals asked this session: 3, the plan approval, the cloud-environment hosts card and the merge order. None could have been avoided: plan-first is mandatory, network settings are a founder step, and the brief put every merge with the founder. The founder's three later messages ("Merge 640 and 666 too", "Merge 673 and 674 too", "Merge 676 when the others are done") were not asked for; #673 and #674 were already covered by "Merge in order".
- Auto-fix was not turned on for these PRs. The merge hold made an automatic follow-up loop less useful, and turning it on is listed below for the founder.

Final status: Merged (16 PRs, 2026-12-16, in the approved order). Not deployed: Deploy Production is blocked by Vercel.
Remaining risk:
- #661 is unconfirmed until the next scheduled README activity run merges bot PR #660.
- The 2b cause is unconfirmed.
- Analytics delivery is unverified until a deployed build carries the key.

Follow-up issue IDs: GAPS-F1 (ESLint ignore for `**/.venv`)
Supersedes: none
Superseded by: none
Reopened by: none

## Founder decisions, batched

1. **Merges:** done (Merge record). Remaining: watch the next README activity run (#660).
2. **Branch rules:**
   - make `Playwright` and the Pilot Golden Path gate required checks after 14 days green on `main`
   - end the tenant isolation advisory window (Q5)
   - if the README bot PR should merge without waiting on the slower checks, allow a ruleset bypass for that bot
3. **SonarCloud:**
   - add `SONAR_TOKEN` and switch from automatic to CI-based analysis, so coverage appears
   - mark the findings the review doc calls safe in the console
4. **Analytics console:**
   - confirm `NEXT_PUBLIC_POSTHOG_KEY` and set `NEXT_PUBLIC_ANALYTICS_PROVIDER=auto` on the production target
   - delete PostHog persons created with an email distinct id
   - Mixpanel: removed (#685); project kept, data untouched (#706). Delete `NEXT_PUBLIC_MIXPANEL_TOKEN`,
     `EXPO_PUBLIC_MIXPANEL_TOKEN` and the `MIXPANEL_*` secrets on hosts (ledger review 2026-12-31)
   - decide on an analytics opt-in (Q4)
5. **Deploy:** choose a Deploy Production option (Q6; B recommended), then the Render production services, deploy-hook secrets and DNS moves for `landing`, `investor`, `lite`, `beta`, `go`, `staging`.
6. **`CLAUDE.md`:** done (#677).
7. **Repository clean-up:**
   - delete the branch `chore/coverage-reporting-and-doc-fix` (nothing on it is missing from `main`; last commit `4979b128` if it ever needs restoring). This session's GitHub proxy refuses branch deletion, so it is a founder step in GitHub's Branches page
   - MUI and Emotion: removed (#678)
   - Vercel packages: `@vercel/analytics` and `@vercel/speed-insights` removed (#681); the `vercel` CLI kept on the founder's instruction
   - pick one AI review bot (Q3)
8. **Mobile and test findings:** Gradle dependency locks, the Android backup flag, and the e2e password fallback (review doc).
9. **NLP:** decide the v2 accuracy gate. Since #640 it runs only on `workflow_dispatch`, so `main` is green; run by hand on #707's branch under `transformers` 5.27.1 (run 51049903148): same 4 targets missed as on 2026-12-07.
10. **Auto-fix:** turn it on for these PRs if wanted (`CLAUDE.md` Approval Load item 1).
