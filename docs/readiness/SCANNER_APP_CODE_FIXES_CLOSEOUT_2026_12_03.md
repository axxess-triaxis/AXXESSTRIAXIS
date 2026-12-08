# Scanner Findings in App and Script Code -- Closeout (2026-12-03)

Branch `fix/codeql-sonar-app-code`, based on `main` at `f1a86222`.

## Evidence chain

- **External signal:** open code-scanning alerts on `main`, read 2026-12-02 with
  `gh api repos/axxess-triaxis/AXXESSTRIAXIS/code-scanning/alerts?state=open` (17 alerts), and open
  SonarCloud issues for project `axxess-triaxis_AXXESSTRIAXIS` (151 in total; this PR covers those
  outside `.github/workflows`, Android, Docker and dependency files).
- **Decision:** the founder asked to fix everything the review bots and scanners flagged. Work was
  split by file area across sessions: workflows, dependencies and `scripts/kafka-local*` are in
  other PRs.
- **Shipped artifact:** the PR for this branch. The PR body lists each finding with its fix.
- **Verification:** below.
- **Current status:** PR open. Not merged. The Vercel checks fail on every PR while the Vercel account
  is blocked; that is known and not caused by this change.

## What changed

- Shared guards:
  - `scripts/lib/script-safety.mjs`: `safeLogText`, `assertSafeGitRef`, `runGit`, `assertAllowedHttpUrl`,
    `assertSafeId`, `githubOutputLine`.
  - `scripts/lib/lite-target.mjs`
  - `scripts/lib/text.mjs`
  - `src/utils/string.ts`: linear-time trim and cut helpers.
  - `src/utils/random.ts`: `randomId`, which uses the CSPRNG only.
  - `src/features/analytics/money.ts`
- CodeQL:
  - Clear-text storage in `src/auth/localProfile.ts` and `src/auth/AuthProvider.tsx`.
  - Incomplete sanitization in `AnalyticsSection.tsx`.
  - Command injection in `scripts/sync-repo-state.mjs` and `scripts/gitlab-mirror-push.mjs`.
  - http-to-file in `scripts/investor-eod-sync.mjs`, with its guards in `scripts/investor-sync-lib.mjs`.
  - file-to-http in `scripts/linear-sync.mjs`.
  - URL substring check in `scripts/validate-lite-mobile-target.mjs`.
  - Useless assignment in `src/services/rag/tenantRagWorkflow.ts`.
  - Trivial conditional in `scripts/mcp-live-test.mjs`.
- SonarCloud:
  - Log injection, request forgery and API traversal.
  - 34 super-linear regexes.
  - Sorts without a compare function.
  - Unawaited promises.
  - `Number.parseInt`.
  - The blocker test with no assertion.
  - `<html lang>`.
  - Empty heading.
  - CSS `@import` order.
  - S3923 and S3403.
  - PRNG (S2245).
  - S7737.
  - `/tmp` use in `apps/callismatic/lambda_handler.py`: dropped when `main` retired the vendored `apps/callismatic` (#623, merged into this branch on 2026-12-06); whether the same `/tmp` use exists in github.com/axxess-triaxis/callismatic is not checked here.

## What did not change

- Not touched: `.github/workflows/*`, `scripts/kafka-local*`, `Dockerfile`, Android files, pnpm
  overrides and lock files.
- S4036 (PATH), S2612 (`chmod 0755` on gradlew) and S2068 (seeded e2e password) were judged safe and
  left as they are. The reasons are in the PR body, for the founder to mark in SonarCloud.
- Deliberate behaviour changes:
  - An email edited in the demo profile no longer persists across reloads.
  - Lead-import email validation rejects consecutive or leading dots in the domain.

## Verified (2026-12-02/03, this worktree)

| Command | Result |
|---|---|
| Regression tests before the fix | red: `string.test.ts` (6), `useWhatsAppLiveEvents.test.ts` (1), `script-safety.test.mjs` and `money.test.ts` (module missing), `random.test.ts` (module missing) |
| `pnpm run typecheck` | pass |
| `pnpm --dir apps/mobile run typecheck` | pass |
| `pnpm run lint` | pass, 0 warnings |
| `pnpm run test` | 421 files passed, 1 skipped (422); 2849 tests passed, 1 skipped (2850) |
| `pnpm run build` | exit 0 |
| `node scripts/validate-lite-mobile-target.mjs`, `mobile-boundary-guard.mjs`, `lite-boundary-guard.mjs`, `mobile-secret-exposure-audit.mjs` | all exit 0 |
| `node scripts/gitlab-mirror-push.mjs --dry-run --source='x;rm'` | refused: unsafe git remote |
| `BRANCH_NAME='a";touch x' node scripts/sync-repo-state.mjs` | refused: unsafe git branch |
| `node scripts/investor-eod-sync.mjs verify x` | refused: not a 40-character SHA |
| Lambda bootstrap, with boto3, mangum and web stubbed | key file and data directory created in a private temp directory (file since removed by #623) |

## Review round (commit 47ab36d5) and merge of main (4e25a19e), 2026-12-06

Fixed 18 review findings on `dd3e17f9` (listed in the 47ab36d5 commit message), each with a test
written first where a unit test was possible. Then merged `origin/main` at `0216da3f`; the one
conflict (`apps/callismatic/lambda_handler.py`, deleted by #623) kept the deletion.

| Command (on 4e25a19e unless stated) | Result |
|---|---|
| `pnpm run typecheck` | exit 0 |
| `pnpm --dir apps/mobile run typecheck` | exit 0 |
| `pnpm run lint` | exit 0, 0 warnings |
| `vitest run --no-file-parallelism` on the 22 affected test files | 22 files passed; 207 tests passed, 1 skipped (POSIX-only execute-permission test, runs in CI) |
| `pnpm run build` (on 47ab36d5's tree, before the merge) | exit 0 |
| Full `pnpm run test` | not completed locally: Node exits 139 (segfault) mid-run on this machine, also at start-up with 750 MB free (same as OPENNLP-E1). Chunks 00 and 01 of 10 (90 files) passed. |
| Full suite in CI on `b4e75b81` ("Repository Quality", [run 47607469515](https://github.com/axxess-triaxis/AXXESSTRIAXIS/actions/runs/47607469515/job/145949266132), conclusion success) | 421 files passed, 1 skipped (422); 2860 tests passed, 1 skipped (2861) |

## Review round 2 (on b4e75b81), 2026-12-06

Six more findings fixed, each with a test that failed first (8 red tests before the fix):

- Git names follow the git check-ref-format rules (so `release!` and `café` pass) and still refuse a
  leading `-`.
- `resolveExecutable` skips `.cmd` and `.bat` launchers on Windows; execFile cannot start them.
- `saveStoredUserProfile` stores the value shown for each edited field: an initials edit with no
  letters keeps the saved initials, and a field the server cleared is removed from the cache.
- `maskPii` masks addresses before phone numbers, so a number running into an address cannot hide it;
  a long phone-number run is masked whole (test added).
- Lead seeds read hyphenated subdomain hosts such as `team.example-group.com` again.

| Command | Result |
|---|---|
| `vitest run --no-file-parallelism` on `scripts/lib`, `src/auth`, `src/privacy`, `src/services/leadSourcing`, `src/utils` | 17 files passed; 180 tests passed, 1 skipped (POSIX-only) |
| `pnpm run typecheck` | exit 0 |
| `eslint` on the changed folders, `--max-warnings 0` | exit 0 |
| Full suite | in CI on the pushed head |

## Review round 3 (on 1633ebe6), 2026-12-06

- CodeQL #60 (js/clear-text-storage-of-sensitive-data, new on 1633ebe6): `saveStoredUserProfile`
  wrote values read from the merged user, which CodeQL traces to the sign-in response. It now writes
  only what the user typed; the merged user is only checked to decide whether a blank edit keeps or
  removes the stored value. Test: a session value is never stored.
- `maskPii` is one leftmost pass again; a phone number that runs straight into an address takes the
  address into the same match (`+1 202 5550123alice@...` is masked whole). Test added.
- Git names: the 200-character cap is gone (git has none). The backslash test now passes a real
  backslash (`String.raw`); before, `"a"` was a backspace and only hit the control-character rule.
- "Required RAG Release Gate" failed on 1633ebe6 (v1 semantic servedByModeShare 0.9815 < 0.9907:
  106 of 108 queries served by semantic, 1 fulltext, 1 full scan). It passed on b4e75b81 and
  45d9e927, and none of 1633ebe6's files are imported by the RAG code (`maskPii` reaches only the
  LangSmith tracer, which is off in CI). Treated as not caused by this PR; the next push reruns it.

| Command | Result |
|---|---|
| Tests first | 3 red before the fix (git length, adjacent phone + address, session value stored) |
| `vitest run --no-file-parallelism` on `scripts/lib`, `src/auth`, `src/privacy`, `src/services/leadSourcing`, `src/utils` | 17 files passed; 181 tests passed, 1 skipped |
| `pnpm run typecheck` | exit 0 |
| `eslint` on the changed folders, `--max-warnings 0` | exit 0 |

## Review round 4 (on 68deb95d), 2026-12-06

- The phone-then-address suffix added in 68deb95d had an unbounded local part, which Sonar flagged
  (typescript:S8786, 1 new issue) and gitar measured as quadratic. The suffix's local part is now capped
  at 64 characters (RFC 5321). Test written first: `"123456789a".repeat(20_000)` took 7.7 s before the
  fix and is under the 500 ms limit after it. Accepted gap: a phone number glued to an address whose
  local part is longer than 64 characters (not a valid address) leaves that address unmasked.
- The RAG release gate passed on 68deb95d, consistent with the 1633ebe6 miss being run-to-run noise.
- `vitest run src/privacy`: 7 tests passed; `pnpm run typecheck` exit 0; `eslint src/privacy` 0 warnings.

## Partial or unverified

- Whether CodeQL and SonarCloud mark these findings fixed is decided by their runs on the PR. Check
  the PR's checks.
- CodeQL #26 and #44-45 may stay open, because CodeQL does not model custom validators for those
  queries. If so, dismiss them as "won't fix" with the reason given in the PR body.
- The Lambda cold start was not run on AWS.

## Approvals asked

None. Every step was reversible and inside the task.
