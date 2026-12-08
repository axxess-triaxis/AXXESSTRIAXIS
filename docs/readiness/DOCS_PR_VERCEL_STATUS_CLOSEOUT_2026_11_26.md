# Docs PR Vercel Status Closeout (2026-11-26)

## Why

PR #590 (`VERCEL_DEPLOY_BUDGET_CLOSEOUT_2026_11_26.md`) set `git.deploymentEnabled` to false for `docs/**` in `vercel.json`. Its closeout expected docs PRs to show "no Vercel status at all". They do not.

Every docs PR since then shows one status that never resolves:

| PR | Head | Status | State | Description |
|---|---|---|---|---|
| #592 | `9e0c34b5` | `Vercel Deployments – AXXESS TRIaxis powered by Triaxis Ventures` | pending | Required and affected projects deploying |
| #597 | `7f1ff204` | same | pending | same |
| #582 | `47462786` | same | pending | same |

There is no per-project `Vercel – <project>` status on these heads.

On code PRs (#590 `4d89ca82`, #584 `033cc0ad`) and on `main` (`14def3b4`), the same status goes from pending to success ("All required and affected projects deployed") once the three project statuses succeed. Source: `gh api repos/axxess-triaxis/AXXESSTRIAXIS/commits/<sha>/statuses`, read 2026-11-26.

Merge When Ready condition 2 (`CLAUDE.md`) allows no pending check. So every docs PR needed a founder yes. #597 got one on 2026-11-26. #592 and #582 were merged with the status pending.

## Research (public Vercel docs, read 2026-11-26)

- The status is Vercel's opt-in **consolidated commit status** for repositories with several projects. See the [changelog](https://vercel.com/changelog/consolidated-commit-status-now-available-for-github) and [Vercel for GitHub, Commit status](https://vercel.com/docs/git/vercel-for-github).
- It is configured per project in **Settings > Git** in the dashboard. The same settings mark which projects are required for merge and which are soft failures.
- The [`git.deploymentEnabled` docs](https://vercel.com/docs/project-configuration/git-configuration) say nothing about commit statuses.
- No `vercel.json` or other repository setting is documented that makes the consolidated status resolve when no project deploys.
- The docs do not contain the exact status strings. They come from the GitHub API reads above.

## Options considered

| Option | Result |
|---|---|
| (a) Repository config change | Not possible: no documented repo-only control. |
| (a') Dashboard: turn off the consolidated status in the three projects | Works, but it is a founder dashboard setting. Left as an optional founder step. |
| (a'') Build docs previews again | Costs about 45 deployments a week and undoes part of #590. Rejected. |
| (a''') An Action that posts `success` under Vercel's status name | Would fake another system's signal. Rejected. |
| **(b) Narrow written exception in Merge When Ready** | **Chosen.** The founder said yes in the session of 2026-11-26 ("Yes, add exception"). |

## What changed

- **`CLAUDE.md`**, Merge When Ready condition 2, adds one named exception. On a docs-only PR, that exact status left pending with "Required and affected projects deploying" counts as the usual skip. All of the following must hold:
  - the branch matches `docs/**`;
  - every changed path, both sides of a rename included, ends in `.md` or is a documentation file under `docs/` (allowlist: `.txt`, `.png`, `.jpg`, `.jpeg`, `.gif`, `.webp`, `.pdf`, `.csv`, `.tsv`, `.json`);
  - no `Vercel – <project>` status exists on the head;
  - `node scripts/docs-pr-vercel-skip.mjs <pr>` prints `"ok":true`.

  The merging session records that output. Any other failed or pending Vercel status still blocks; successful ones do not.
- **`scripts/docs-pr-vercel-skip.mjs`** is a new, read-only checker:
  - It sends GitHub REST GET requests with `GITHUB_TOKEN` or `GH_TOKEN`; locally, `$env:GITHUB_TOKEN = gh auth token`.
  - It reads `vercel.json` live for the branch rule.
  - It prints `"ok":true` only when every docs-only condition holds, and `"exception_needed"` says whether the never-ending pending status is present.
  - Any other `Vercel…` status context, such as a renamed summary, makes it refuse.
- **`scripts/docs-pr-vercel-skip.test.mjs`** is new, with 32 tests.
- **Pointers:**
  - `docs/readiness/GOVERNANCE_RULES.md` and `docs/readiness/TEST_GOVERNANCE.md` point to the exception.
  - `docs/VERCEL_DEPLOYMENT.md` gets the corrected description.
- **Overlap with #598** (`5cc3d12c`, merged 2026-11-26): it corrected the pointer docs and listed the pending combined status as a usual skip in `TEST_GOVERNANCE.md` for both `docs/**` and `dependabot/**`. It did not change `CLAUDE.md`, and it set no file-type condition. The merge with `main` (`ba54b49f`) keeps #598's text and adds the `CLAUDE.md` exception and the checker for `docs/**`. For `dependabot/**`, `TEST_GOVERNANCE.md` now says plainly that `CLAUDE.md` names no exception yet.
- **Records:** a Decision Ledger row and matrix row `DOCS-PR-VERCEL-STATUS`.

## What did not change

- No Vercel dashboard setting.
- No secret.
- No `vercel.json` change.
- No deploy.
- `dependabot/**` PRs get no `CLAUDE.md` exception. Open founder decision: #598's `TEST_GOVERNANCE.md` line calls their pending combined status a usual skip, but the founder's yes in this session covered docs PRs only. Until the founder decides, treat `CLAUDE.md` as governing: a Dependabot PR with that status pending still needs a founder yes, or the dashboard step.
- No other check is relaxed. The rest of Merge When Ready is unchanged.

## Verification

- Regression test first: `scripts/docs-pr-vercel-skip.test.mjs` was written before the checker.
  - The first run happened while dependency install was still running. By the time it executed, the checker existed, so a "module missing" failure was not captured.
  - That first run did fail 1 of 18 tests: "refuses a docs branch that changes docs/site/app.ts". The first draft allowed any file under `docs/`. The checker was tightened to refuse code extensions there.
- `pnpm exec vitest run scripts/docs-pr-vercel-skip.test.mjs scripts/vercel-deploy-budget.test.mjs`: 2 files and 50 of 50 tests passed.
- Live dry run on real PRs (read-only):
  - `node scripts/docs-pr-vercel-skip.mjs 597`: `{"ok":true,"problems":[]}`, exit 0 (head `7f1ff204`).
  - `592`: ok, exit 0.
  - `582`: ok, exit 0.
  - `590` (code PR): summary success, ok, exit 0.
- Standard suite, run locally on this branch:
  - `pnpm run typecheck`: exit 0.
  - `pnpm run lint` (`--max-warnings=0`): exit 0.
  - `pnpm run build`: exit 0.
  - `pnpm run test`, full local run: did not finish. Node segfaulted (exit 139) after a Vitest worker for `src/app/api/rag/query/route.test.ts` was "torn down or never initialized", and `DashboardSection.test.tsx` ED3-04 timed out at 18 s. This is the known local worker pattern (`FAILED_OR_TIMED_OUT_CHECKS.md`, "Known recurring pattern: Vitest Worker exited unexpectedly"; also seen in the #590 closeout). This PR changes no `src/` file. Rerun of just those two files: `pnpm exec vitest run src/app/api/rag/query/route.test.ts src/features/dashboard/DashboardSection.test.tsx`, 2 files and 20 of 20 tests passed.
  - CI on head `925fa3ec` (read 2026-12-06): the full test suite passed in CI. Job "Build, Lint, Type Check" 146138641951 (run 47667449373) succeeded, and so did its Test step. Vercel and SonarCloud failed; see "Review and CI round, 2026-12-06" below.
  - CI on head `ff8f8bee`: the same job 146148209262 (run 47670491245) succeeded, with Test passing. SonarCloud failed again (round 2 below), and Vercel still reports "Account is blocked.". The CI result for the follow-up head is in the PR, not here, because this file is part of that head.
- Pre-merge check on a new docs PR, #601. It was run before this PR merges, so it shows the checker and the status, not a merge made under the rule. Branch `docs/vercel-status-exception-check`, head `12a93977`, one new file under `docs/readiness/`:
  - Commit statuses, read 2026-12-06 with `gh api .../commits/12a93977.../statuses`: one status, `Vercel Deployments – AXXESS TRIaxis powered by Triaxis Ventures`, `pending`, "Required and affected projects deploying", created 2026-11-27T04:47:46Z. No `Vercel – <project>` status. Still pending 9 days later.
  - Check runs on the same head, all completed: success for Build, Lint, Type Check; CodeQL (2); Secret Scan; Sprint 27/29 Pilot Acceptance Gate; dependency-review; mobile-validate; playwright; pnpm Critical Vulnerability Gate; rls-artifact-check. Supabase Preview was skipped.
  - `node scripts/docs-pr-vercel-skip.mjs 601` (first checker version, read 2026-12-06): `{"pr":601,"head":"12a93977166f26affce4604d1ba872b2094376f2","branch":"docs/vercel-status-exception-check","ok":true,"problems":[]}`, exit 0. The first two tries on 2026-11-27 printed `"ok":false` ("could not read the PR from GitHub: ... TLS handshake timeout") with exit 1, which is the fail-closed path.
  - #601 is not merged by this task. It needs a head that contains the current `main`, and this PR has to land first.

## Review and CI round, 2026-12-06

Head `925fa3ec` is your GitHub "update branch" merge of `main`. CI on it, read 2026-12-06:

- **Vercel failed for all three projects with "Account is blocked."** The summary failed too ("1 required project failed to deploy").
  - `main` (`df504104`) shows the same four failures, so this is an account-level block, not this PR.
  - On #601 (`637ca0c2`, also an "update branch" merge), the three projects posted the same failure even though `docs/**` has deployments turned off.
  - The exception does not cover any of this. The new checker refuses #601 now: `"ok":false`, "a Vercel deployment ran" and "is failure".
  - Founder-owned: unblock the Vercel account. Until then no PR is fully ready.
- **SonarCloud quality gate failed** on "B Security Rating on New Code". The only issue was `javascript:S4036` at `scripts/docs-pr-vercel-skip.mjs:71`, the `PATH` lookup in `execFileSync("gh")`. The checker now uses `fetch` against the GitHub REST API with a token, which is the pattern in `scripts/investor-eod-sync.mjs`, so it runs no executable.

Review findings acted on (CodeRabbit, gitar-bot):

- an allowlist of documentation types under `docs/`, replacing the code-extension denylist (`.bash`, `.rb`, `.c`, extensionless and `.html` were let through before);
- both paths of a rename are checked;
- `"ok":true` is only printed when the docs-only conditions hold, plus `exception_needed`;
- a small glob matcher replaces `path.posix.matchesGlob`, which needs Node 22.5 while `engines` allows 22.0;
- this closeout: CI placeholder, files list, "non-success" wording, evidence dates, #601 marked as a pre-merge check, and the renamed-status limitation.

Regression evidence:

- The new test file against the previous checker: 13 of 29 failed.
- Against the new checker: 29 of 29 passed (`npx vitest run scripts/docs-pr-vercel-skip.test.mjs` with Vitest 5.1.0, run from a scratch copy because this checkout is sparse).

Live runs with the new checker, 2026-12-06:

- #597: `{"ok":true,"exception_needed":true,"problems":[]}`, exit 0.
- #599: `"ok":false`, because it is not a docs branch and has non-docs files.
- #601: `"ok":false`, as above.
- Without a token: `"ok":false`, "GITHUB_TOKEN (or GH_TOKEN) is not set", exit 1.

### Round 2 (head `ff8f8bee`, 2026-12-06)

- **SonarCloud** reported three issues at the new `fetch` code:
  - `jssecurity:S7044` (API traversal) and `jssecurity:S8476` (request forgery), because the URL was built from the command-line `--repo` and PR arguments;
  - `javascript:S8786`, the backtracking regex in the `Link` header parsing.
- Fixes:
  - The repository is now fixed to `axxess-triaxis/AXXESSTRIAXIS`; `--repo` is removed.
  - The PR number must be a positive integer of up to 7 digits (`parsePrNumber`).
  - Pagination follows only `rel="next"` links back to the same API, parsed without a regex (`nextLink`).
- **CodeRabbit** said the file list was not tied to one head, and that GitHub lists at most 3000 files. The checker now:
  - reads the PR again after the files and statuses, and refuses if the head moved;
  - refuses when the listed file count differs from the PR's `changed_files`, or reaches 3000.
- Tests: 31 of 31 passed with Vitest 5.1.0 from a scratch copy.
- Live runs, 2026-12-06:
  - #597: `"ok":true`, exit 0.
  - #601: `"ok":false`, because of the Vercel account block.
  - #599: `"ok":false`, because it is not a docs-only PR.
  - With the argument `../../x`: the usage message, exit 2.

### Round 3 (head `5e65242c`, 2026-12-07)

- **SonarCloud** still reported `jssecurity:S7044` and `S8476` at the `fetch` call, tracing the PR number from the command line, plus `javascript:S7773` (`NaN`). Fixes:
  - Every request URL now goes through `safeApiUrl`, which allows only `https://api.github.com` and this repository's path. The PR number and head SHA are encoded with `encodeURIComponent`, and `Number.NaN` replaces `NaN`.
- **gitar-bot and CodeRabbit** found that GitHub's next-page links use the numeric route `https://api.github.com/repositories/1287085226/…`, which the checker rejected. Pagination therefore stopped after page one: a docs PR with more than 100 files was refused, and a status beyond the first 100 could be missed. Fixes:
  - That route is now accepted for this repository's ID only. The ID was read from `gh api repos/axxess-triaxis/AXXESSTRIAXIS`, and the `Link` header format was observed on 2026-12-07.
  - A next link anywhere else throws, so a list can no longer end early in silence.
- Tests: 32 of 32 passed with Vitest 5.1.0 from a scratch copy. One test uses GitHub's real header shape.
  - Exact command: `npx vitest run scripts/docs-pr-vercel-skip.test.mjs`, run in a scratch folder holding copies of `scripts/docs-pr-vercel-skip.mjs`, `scripts/docs-pr-vercel-skip.test.mjs` and `vercel.json` (this checkout is sparse and has no `node_modules`).
- Live runs, 2026-12-07:
  - #597: `"ok":true`.
  - #601: `"ok":false`, because of the Vercel account block.
  - #599: `"ok":false`, because it is not a docs-only PR.
- Still not testable from here: a real PR with more than 100 files or more than 100 statuses.
- This round is kept as history. Round 4 replaced its pagination: `safeApiUrl`, `nextLink` and the numeric-route allowance are gone.

### Round 4 (head `44c6233`, 2026-12-07)

- PR #599, branch `chore/docs-pr-vercel-status-skip`. Commit `44c6233` ("fix(scripts): page by number instead of following Link URLs") was pushed by the founder, not by this session. It changed only `scripts/docs-pr-vercel-skip.mjs` and `scripts/docs-pr-vercel-skip.test.mjs`. Local and remote branch heads matched at `44c6233` on 2026-12-08 before this note was written.
- What the checker does now:
  - The `Link` header URL is never followed. `hasNextPage` only reads whether a `rel="next"` part exists, splitting on `,` and `;` without a regex.
  - `pageUrl(path, page)` builds every list request from the fixed base `https://api.github.com/repos/axxess-triaxis/AXXESSTRIAXIS`, a fixed path and a positive safe-integer page number; anything else throws.
  - `checkedSha` lets the head SHA into a path only when it is exactly 40 lowercase hex characters.
  - `getAll` stops after 40 pages (`MAX_PAGES`; 3000 files at 100 a page is 30 pages) and throws if more remain, so a bad header cannot loop or end a list early in silence. An empty page also ends the list.
  - Unchanged from Round 3: the PR number must match `^\d{1,7}$`; the head is read again after the lists and the check refuses if it moved; it refuses at 3000 files or when the listed count differs from `changed_files`.
- SonarCloud passed at `44c6233`.
- **CodeRabbit (review 6215847793)** noted that the rule said to run the checker with a GitHub token but not from where. Run from the PR's own checkout, PR-controlled code (the script or `vercel.json`) would run with that token before the file filter could refuse the PR. `CLAUDE.md`, `docs/VERCEL_DEPLOYMENT.md`, `docs/readiness/GOVERNANCE_RULES.md` and `docs/readiness/TEST_GOVERNANCE.md` now say to run it from a checkout of current `main`, never the PR's own checkout. This narrows the founder-approved exception; it does not widen it.
- Tests at `44c6233`, 2026-12-08: 33 of 33 passed, Vitest 5.1.0 on Node 24.18.0, same command and scratch setup as Round 3.
- Still not testable from here: a real PR with more than 100 files or more than 100 statuses.

## Remains partial or unsupported

- If Vercel renames the status, the renamed status is not covered by the exception. Merge When Ready treats it as just another pending check, and it blocks.
  - The checker catches a renamed context only when it still starts with `Vercel`, reporting it as an unknown Vercel status (exit 1). A rename such as "Deployments by Vercel" would not be caught.
  - So the merging session must still check every other pending status itself, as condition 2 already requires.
  - A changed description on the named status also fails closed.
- The optional founder step is to turn off the consolidated status in Vercel Settings > Git for `axxesstriaxis`, `triaxis-www-frontend-import` and `triaxis-product-investor-demo`. The exception then goes unused. Founder-owned, not done.
- The 50 to 70% approval reduction is not measured here. The Decision Ledger outcome is pending and will be reviewed by 2026-12-10.

## Approvals asked this session

One: whether to add the rule exception. It is a governance change and could not have been avoided.

## Closeout Evidence

- Issue ID: DOCS-PR-VERCEL-STATUS
- Branch: `chore/docs-pr-vercel-status-skip`. It is not a `docs/**` branch because it adds a script.
- PR: see PR
- Files changed: `CLAUDE.md`, `scripts/docs-pr-vercel-skip.mjs`, `scripts/docs-pr-vercel-skip.test.mjs`, `docs/VERCEL_DEPLOYMENT.md`, `docs/readiness/GOVERNANCE_RULES.md`, `docs/readiness/TEST_GOVERNANCE.md`, `docs/readiness/DECISION_OUTCOME_LEDGER.md`, `docs/readiness/ACTIONABLES_READINESS_MATRIX.md`, this file
