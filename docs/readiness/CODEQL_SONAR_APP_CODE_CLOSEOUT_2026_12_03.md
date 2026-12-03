# CodeQL and SonarCloud App-Code Fixes -- Closeout (2026-12-03)

## What this is

The open code-scanning findings on `main` (17 CodeQL alerts, plus SonarCloud findings in app code,
scripts and build files) fixed in one branch, `fix/codeql-sonar-app-code`.

External signal: the GitHub code-scanning alert list for `axxess-triaxis/AXXESSTRIAXIS`
(`gh api repos/axxess-triaxis/AXXESSTRIAXIS/code-scanning/alerts?state=open`, read 2026-12-03) and
SonarCloud findings on the same files. Dependabot alerts read the same day.

## What changed

Commit 1 (`bcb7a65b`, build and dependency findings):

- `pnpm-workspace.yaml`, `pnpm-lock.yaml`: minimatch override moved to `^11.0.7`
  (Dependabot GHSA-cf2h-pxjq-68xw).
- `Dockerfile`: the runner stage runs as `USER node` (Sonar docker:S6471).
- Capacitor Cordova plugins `AndroidManifest.xml`: `usesCleartextTraffic="false"` (Sonar xml:S5332),
  the value the app manifest already sets.
- `apps/callismatic/uv.lock` added (Sonar text:S8565).

Commit 2 (app code and scripts):

| CodeQL alert (count) | File | Fix |
|---|---|---|
| js/incomplete-sanitization (4) | `src/features/analytics/AnalyticsSection.tsx` | `parseMillions` in `src/features/analytics/money.ts` removes every `$`, `,` and `M` |
| js/indirect-command-line-injection (3) | `scripts/sync-repo-state.mjs` | git runs with an argument array (`runGit`), the CI branch name passes `assertSafeGitRef` |
| js/indirect-command-line-injection (3) | `scripts/gitlab-mirror-push.mjs` | same, for remote and branch names from argv and git |
| js/http-to-file-access (2) | `scripts/investor-eod-sync.mjs` | SHA and owner/name checked; `$GITHUB_OUTPUT` lines built by `githubOutputLine` |
| js/file-access-to-http (1) | `scripts/linear-sync.mjs` | titles sent to Linear cleaned and capped at 250 characters |
| js/incomplete-url-substring-sanitization (1) | `scripts/validate-lite-mobile-target.mjs` | `pointsAtLiteSurface` in `scripts/lib/lite-target.mjs` parses URLs and compares the host |
| js/clear-text-storage-of-sensitive-data (1) | `src/auth/localProfile.ts` | the email address is no longer kept in localStorage; only display fields are stored |
| js/useless-assignment-to-local (1) | `src/services/rag/tenantRagWorkflow.ts` | `versionNumber` declared where it is used |
| js/trivial-conditional (1) | `scripts/mcp-live-test.mjs` | the pass result is computed once from the recorded steps |

SonarCloud findings in the same commit:

- Predictable randomness (S2245): `src/utils/random.ts` (`randomId`, CSPRNG only, no `Math.random`
  path), used by `sandboxRuntime.ts`, `oauthProvider.ts` (OAuth state nonce) and `aiRouter.ts`.
- Quadratic trimming regexes (S8786): linear helpers in `src/utils/string.ts` (`trimCharEnd`,
  `trimCharBoth`, `trimCharsEnd`, `cutAtFirst`, `trimTrailingBlanksPerLine`, `splitOnTags`), used in
  lead sourcing, outbound clients, integrations and routing.
- Log injection and request forgery guards for scripts: `scripts/lib/script-safety.mjs`
  (`safeLogText`, `assertSafeGitRef`, `runGit`, `assertAllowedHttpUrl`, `assertSafeId`,
  `githubOutputLine`), with tests in `scripts/lib/script-safety.test.mjs`.
- Publicly writable temp paths (python:S5443): `apps/callismatic/lambda_handler.py` writes the
  Google service-account key into a `tempfile.mkdtemp` directory, created `O_EXCL`, mode 0600.
- Smaller readability and reliability findings (sort comparators, unhandled promise rejections,
  `replaceAll`) in the remaining files of the commit.

## What did not change

- **tar** (Dependabot, 3 high alerts): not overridden. The only fixed version is tar 8.0.0, an API
  rewrite that every `^7` consumer would break on, and still inside the `minimumReleaseAge` window.
  Stays open; revisit when consumers move to 8.
- **jackson-databind** in `workers/opennlp/pom.xml` (6 alerts): left to Dependabot PR #600.
- No behaviour change for signed-in users beyond the email no longer being read back from
  localStorage (it always comes from the session or server profile).
- Workflow hardening is in a separate PR (#616), not here.

## Closeout Evidence

Issue ID: open CodeQL and SonarCloud findings, 2026-12-03
Title: CodeQL and SonarCloud app-code fixes
Origin plan: session brief (acceptance criteria below)
Implementation commit(s): `bcb7a65b` and the app-code commit on this branch
PR: VERIFY_PR
Branch: `fix/codeql-sonar-app-code`

Verification result (raw, not paraphrased), local Windows machine, 2026-12-03:
- Typecheck: PASS, `pnpm run typecheck` exit 0
- Mobile typecheck: PASS, `pnpm --dir apps/mobile run typecheck` exit 0
- Lint: PASS, `pnpm run lint` (`eslint . --max-warnings=0`) exit 0
- Vitest, full run `pnpm run test`: Test Files 344 passed, 1 skipped (345); Tests 2473 passed, 1 skipped
  (2474); Errors 77. All 77 errors are `[vitest-pool]: Failed to start threads worker ... Timeout
  waiting for worker to respond` (77 of 77 lines match); no test assertion failed.
- Vitest, targeted rerun of those 77 files (`vitest run --maxWorkers=2`, then `--pool=forks
  --maxWorkers=1`, in batches): 57 files ran, all passed, 296 tests passed, 0 failed. The other 20
  files still could not start a worker on this machine (about 48 s startup per worker, two runs ended
  in a Node segmentation fault, exit 139). Their result is the PR's CI Vitest run.
- Build: VERIFY_BUILD
- CI on the PR: VERIFY_CI

Acceptance criteria (as stated before the work began): typecheck, mobile typecheck, lint (zero
warnings), tests and build pass; PR open with green checks; the PR's CodeQL run shows the 17 alerts
fixed; this closeout recorded.

Regression test: `src/features/analytics/money.test.ts`, `src/utils/random.test.ts`,
`src/utils/string.test.ts`, `src/auth/localProfile.test.ts` and `scripts/lib/script-safety.test.mjs`
cover the new helpers and the changed storage behaviour. The CodeQL run on the PR is the check
that the alerts themselves close.

Errors hit this session:
- Error: 77 Vitest worker-start timeouts in the full local run, plus 14 + 6 more and two Node
  segmentation faults in the targeted reruns.
  Resolution: recorded as OPENNLP-E1 (worker start-up on this machine, fix in open PR #613); 57 of
  the 77 files passed on rerun, the other 20 are covered by the PR's CI run.
- Error: PR check "pnpm Critical Vulnerability Gate" is expected to fail on the new critical advisory
  GHSA-ghv9-86vm-4v8m (cross-spawn >=7.0.0 <7.1.0, lockfile 7.0.6 via apps/mobile > expo >
  @expo/cli). Not caused by this branch; `main` last passed the gate on 2026-11-27, before the
  advisory. The fixed version cannot install until 2026-12-05 18:48 UTC (7-day minimumReleaseAge);
  an earlier exemption is a founder decision.
  Resolution: recorded as external, owner founder (see PR #619 comment 7376920556).
- Error: Vercel checks fail with "Account is blocked" (account state since 2026-11-30).
  Resolution: recorded as external, owner founder.

Final status: VERIFY_STATUS
Remaining risk: tar alerts stay open (see above). The PR is not fully ready to merge while the
cross-spawn gate and the Vercel checks fail for the external reasons above; it waits for those.
Follow-up issue IDs: tar 8 migration (no ID yet).
