# Gap Closure Plan, 2026-12-16

Governed by: `CLAUDE.md` (plan first, regression test first, evidence chain). Origin: a private coding analytics
report the founder had made on 2026-12-15 (kept out of this public repository). Every item below was re-measured
against `main` at `55715298` on 2026-12-15/16 in this cloud session; where the measurement differs from the
report, the measurement wins and the difference is stated.

**Hold, applies to every PR in this plan:** nothing is merged and auto-merge is not turned on, even when a PR meets
"Merge When Ready". The founder approves each merge. (2026-12-16: the founder approved the merges in order; see the closeout's "Merge record".)

## Acceptance criteria (whole plan)

1. Every gap is either fixed in an open PR on a `gaps/*` branch with tests, or listed with its exact blocker and the
   decision needed.
2. Baseline suite results on `main` and per-PR results are recorded with exact counts.
3. No merge, deploy, hosted migration, secret, DNS, console, repository-setting or branch-rule change.
4. A closeout in `docs/readiness/` with a per-gap table, plus matrix, evidence-index and ledger rows.

## Re-verification of each gap (evidence)

| # | Gap | Measured | Differs from report? |
|---|---|---|---|
| 1 | Dependencies | Lockfile has `dompurify` 3.4.17 (via `posthog-js`), `ws` 8.22.1 (runtime via `langsmith`; dev via Expo, Vercel CLI) and 7.5.13 (React Native, dev), `terser` 5.51.2 (Metro, dev), `node-forge` 1.4.3 (Expo, dev), `minimatch` 11.0.8/11.0.9 (Expo, Vercel CLI, typescript-eslint; dev), `css-what` 6.2.2 (via `@capacitor/assets`, dev), `tar` 7.5.22 (Capacitor CLI, Faro CLI, Vercel CLI; dev). `workers/nlp-classifier/uv.lock` has `transformers` 4.57.6. An override in `pnpm-workspace.yaml` pins `posthog-js: 1.407.3` and `posthog-node: 5.49.1`, below the `^1.450.0` / `^5.56.2` that `package.json` declares: this holds `dompurify` back and is the likely reason Dependabot's security update could not open a PR. | Alert list not readable by this session (Dependabot API returns 403), so counts are not re-verified; versions are. |
| 2a | `README activity` red | Run 49153022108, step "Merge": `Pull request #656 is not mergeable: the base branch policy prohibits the merge`. The `Main Protection Ruleset` was updated 2026-12-10 12:24 UTC (after the last green run on 12-09) and now requires `CodeQL (javascript-typescript)`, `CodeQL (java-kotlin)`, `Secret Scan`, `dependency-review` and `pnpm Critical Vulnerability Gate`. The workflow only starts `ci.yml` on its PR (a PR opened with `GITHUB_TOKEN` starts no workflows), so those five checks never appear on the PR head. | Root cause confirmed. Also: `CLAUDE.md` says "`main` has no required status checks"; that is no longer true. |
| 2b | `Stack E2E (staging)` red | Runs on 11-30, 12-07, 12-14 all fail in `assertStagingBundle`: no script fetched from `staging.triaxisventures.com/auth` contains the staging Supabase ref. Last green run 11-26; Vercel has refused deploys since 11-30. The helper collects script paths with a regex, so a page with no Next.js scripts (for example a Vercel block or login page) produces exactly this message. | Cause still unconfirmed: this session cannot reach the staging host (network policy). |
| 2c | `Deploy Production` | Targets Vercel, blocked. PR 615 (migration plan) was merged 2026-12-06; `CLAUDE.md` still calls it unmerged. | Options only; no retarget. |
| 3 | SonarCloud | 50 open issues on `main` (48 vulnerabilities, 2 bugs), read from the public SonarCloud API: 27 in `.github/workflows/nlp-classifier.yml` (unlocked `uv` installs, setup scripts, `npx`), 8 PATH hotspots in scripts, 2 log injection (`scripts/mcp-live-test.mjs:59`, `scripts/linear-sync.mjs:159`), 1 request forgery (`scripts/readme-activity.mjs:104`), 5 path traversal in classifier CLIs, 2 Gradle lock files, 1 Android backup flag, 1 mobile build permission, 1 e2e test password. Bugs: `scripts/faro-sourcemaps.mjs:131` (critical, throw inside `finally`) and a self-comparing Python test assertion. | Matches. |
| 4 | Coverage | `pnpm run test:coverage` and `@vitest/coverage-v8` exist; no workflow runs them. SonarCloud uses automatic analysis (no `sonar-project.properties`), which cannot import coverage. Branch `chore/coverage-reporting-and-doc-fix` (2026-07-20) shares only the repository's first commit (`ca970d22`, 2026-07-02) with `main`: its other 217 commits are a separate copy of the July history, re-rooted after PR #133 merged its coverage change on 2026-07-20. Its files match `main` at #133's merge (`e5f8dcc0`) except four beta-feedback PDF/zip files that are on `main` only, so it holds nothing `main` lacks. (Corrected 2026-12-17: an earlier version said it shared no history; that came from this session's shallow clone, not GitHub's comparison.) Nothing in it needs reusing. | Matches. |
| 5 | Playwright / Pilot gate | Last 100 PR runs: 35 Playwright and 34 Pilot failures. 31/30 are one error: `@sentry/nextjs` 11 stopped exporting `withSentryConfig` (6 to 8 Dec), fixed on `main` by `b82fa1a`. The other 4 are bot README PRs whose runs have zero jobs. No flaky test found. Tenant isolation: all six files in `security-isolation-tests.yml` match Vitest's default include and are not excluded, so `pnpm run test` in the required `Build, Lint, Type Check` runs them (confirmed in the baseline log). The advisory job passed 39 of its last 40 runs (1 cancelled). | Failures are real but not flaky; cause already fixed. |
| 6 | Analytics | (a) `src/app/api/auth/sign-up/route.ts` sends the user's **email address as the PostHog distinct id**: personal data. (b) Named events only flow when `NEXT_PUBLIC_ANALYTICS_PROVIDER` is `posthog`, `mixpanel` or `auto`; unset means `noop` (`providers.ts`), while `.env.example`'s comment says a key alone turns tracking on. `render.yaml` does not set it. (c) The SDK (`instrumentation-client.ts`) needs only the key, so zero events at all also means the key was not in any deployed build, or no build has shipped (Vercel blocked since 11-30): a console check for the founder. (d) Session recording is not disabled in code on the web (only in the native app); "off" is a PostHog project setting. | (a) is new. |
| 7 | Hotspots | `DashboardSection.tsx` 696 lines (1 test file), `TasksSection.tsx` 921 (3), `KnowledgeHubSection.tsx` 869 (**none**), `IntegrationsSection.tsx` 1655, `AIWorkspaceSection.tsx` 906, `parseScheduleInput` in `src/services/leadSourcing/schedule.ts:93`, `buildDashboardSnapshot` in `src/services/dashboard/buildDashboardSnapshot.ts:106`, `supabaseEnterpriseRepositories.ts` 1841, `toolRegistry.ts` 998. | `IntegrationsSection.test.ts` and `AIWorkspaceSection.test.ts` already exist (`.ts`, not `.tsx`); the report was wrong there. |
| 8 | Stack overlap | `@mui/material`, `@mui/icons-material`, `@emotion/*` installed, **0 imports** in `src`, `apps`, `packages`; 31 files import Radix. `@vercel/analytics`, `@vercel/speed-insights` and the `vercel` CLI installed. | MUI is unused, not "in use". |
| 9 | Decisions | To be drawn from code, commits and docs only. | n/a |

## Baseline on `main` (`55715298`, this cloud session, 2026-12-16)

| Command | Result |
|---|---|
| `pnpm run typecheck` | PASS (exit 0, 16 s) |
| `pnpm --dir apps/mobile run typecheck` | PASS (exit 0, `tsc --noEmit`) |
| `pnpm run lint` | PASS (exit 0, zero warnings) |
| `pnpm run test` | PASS: 437 files passed, 1 skipped (438); 3055 tests passed, 2 skipped (3057); 100 s |
| `pnpm run build` | PASS (exit 0, compiled in 18 s) |
| `pnpm run supabase:verify` | PASS: 131 tables, 131 under RLS; 1 known warning (permissive `using (true)` in `20260702165736_initial_enterprise_schema.sql`) |

Skips: `src/services/ai/tracing/langsmithTracer.live.test.ts` is `describe.skipIf(!live)` (needs a LangSmith key); one
test in `scripts/lib/script-safety.test.mjs` runs only on Windows (`it.runIf(process.platform === "win32")`).
Playwright was not run for the baseline: no UI change yet.

## PRs, in working order

Each PR states the merge hold, its acceptance criteria, its tests and its exact results.

| Order | Branch | Gap | Fix | Regression / characterisation test first |
|---|---|---|---|---|
| 1 | `gaps/readme-activity-required-checks` | 2a | Add `workflow_dispatch` to `security.yml`; README workflow starts `security.yml` as well as `ci.yml` and waits for both before merging. | Node test that fails today: the workflows README activity starts must produce every check the ruleset requires (list kept in the test with its source). |
| 2 | `gaps/deps-runtime` | 1 | Lift `posthog-js` / `posthog-node` overrides to the newest release past the 7-day gate (release notes read), `dompurify` to 3.5.x, `ws` 8 to ≥8.23.0 (runtime via `langsmith`). | `pnpm audit --prod` before/after; full suite and build. |
| 3 | `gaps/deps-dev` | 1 | `ws` 7.5.14, `terser` ≥5.51.3, `node-forge` 1.4.4, `minimatch` ≥11.0.10. `css-what` 8 and `tar` 8 are majors: check compatibility with their consumers; if incompatible, leave open with exposure assessment. | `pnpm audit` before/after; suite. |
| 4 | `gaps/nlp-transformers` | 1 | Try `transformers` 5.x in `uv.lock`; run the worker's tests. If it breaks, document exposure (training-only, not deployed, pinned model revision) instead. Alert 267 has no patch: exposure note only. | Worker `pytest`. |
| 5 | `gaps/sonar-scripts` | 3 | Fix the `finally` throw bug, sanitize the two log-injection sinks, review the request-forgery finding, fix the self-comparing test; document the PATH, test-password and mobile findings as reviewed with reasons. | Tests reproducing the `finally` bug and log-line injection fail first. |
| 6 | `gaps/sonar-nlp-workflow` | 3 | Locked, no-build `uv` installs and pinned `npx` in `nlp-classifier.yml`. Overlaps open PR 640 (same file, different hunk): merge after 640. | Workflow lint (`actionlint`). |
| 7 | `gaps/coverage-ci` | 4 | New `coverage.yml` workflow: runs coverage, publishes summary to the job summary and `lcov` as an artifact. SonarCloud import needs CI-based analysis and a `SONAR_TOKEN` secret: founder decision. | Workflow lint; local coverage run. |
| 8 | `gaps/stack-e2e-diagnostics` | 2b | Guard unchanged in strictness; its failure message names the HTTP status, final host and number of scripts found, so the next run tells a block page from a wrong database. Avoids lines PR 648 edits. | Test that a block page yields the diagnostic and still refuses. |
| 9 | `gaps/tenant-isolation-guard` | 5 | Test that every file in `security-isolation-tests.yml` exists and is inside Vitest's scope (so the required check runs it). Recommend, not make, required checks. | The new test. |
| 10 | `gaps/analytics-privacy-events` | 6 | No email as distinct id; five events with tests: `sign_up_completed`, `workspace_created`, `integration_connected`, `first_task_completed`, and 7-day return as a PostHog retention query (documented). Respects existing consent and sanitizer; session recording untouched; `render.yaml` sets `NEXT_PUBLIC_ANALYTICS_PROVIDER=auto` (non-secret). | Test that fails today on the email distinct id. |
| 11 | `gaps/hotspot-<area>` (one per area) | 7 | Characterisation tests first, then behaviour-preserving extraction: KnowledgeHub tests, `parseScheduleInput` block, `buildDashboardSnapshot` by source, Dashboard/Tasks sections, repository and tool-registry duplication. | Characterisation tests pass before and after. |
| 12 | `docs/gaps-closeout-2026-12-16` | 2c, 8, 9, all | Deploy options, stack-overlap recommendations, provable decisions with evidence, questions, closeout, matrix, evidence index, ledger. | Link/path check. |

## Out of scope (decisions for the founder)

Merges; deploys; ruleset/required-check changes; `SONAR_TOKEN`; PostHog/Vercel/Render consoles; DNS; removing MUI,
Vercel packages or review bots; retargeting `Deploy Production`; editing `CLAUDE.md`'s stale facts.
