# CodeQL and SonarCloud App-Code Fixes -- Closeout (2026-12-03)

## What this is

A record of PR #618 (`fix/codeql-sonar-app-code`) as it stands at head `16485083`. The PR fixes the
open CodeQL alerts and SonarCloud findings in app code and scripts.

External signal: the GitHub code-scanning alert list for `axxess-triaxis/AXXESSTRIAXIS`
(`gh api repos/axxess-triaxis/AXXESSTRIAXIS/code-scanning/alerts?state=open`, read 2026-12-03),
which listed 17 open CodeQL alerts, all in files this PR changes.

## Who made what (provenance)

- `0a9e88cf` (fix: clear CodeQL alerts and SonarCloud issues in app and script code) and `dd3e17f9`
  (fix: resolve git from absolute PATH entries; boolean isolation flags) contain all the code changes.
  Another Claude session made them and opened #618; this closeout's author did not write them.
- `16485083` adds only this document. Its commit message reads as if it contained the alert fixes;
  it does not. The message is left as is (no amend, no force-push) and the PR has a comment saying so.
- The build and dependency fixes (minimatch override, non-root Dockerfile, cleartext flag, Callismatic
  `uv.lock`) are not in this PR. They are commit `bcb7a65b` on `fix/high-dependabot-sonar`.

## What changed (in 0a9e88cf + dd3e17f9; 65 files, +983 / -226 against `f1a86222`)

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

SonarCloud findings in the same commits:

- Predictable randomness (S2245): `src/utils/random.ts` (`randomId`, CSPRNG only), used by
  `sandboxRuntime.ts`, `oauthProvider.ts` (OAuth state nonce) and `aiRouter.ts`.
- Quadratic trimming regexes (S8786): linear helpers in `src/utils/string.ts`, used in lead sourcing,
  outbound clients, integrations and routing.
- Log injection and request forgery guards for scripts: `scripts/lib/script-safety.mjs`, with tests in
  `scripts/lib/script-safety.test.mjs` (extended in `dd3e17f9`).
- Publicly writable temp paths (python:S5443): `apps/callismatic/lambda_handler.py` writes the Google
  service-account key into a `tempfile.mkdtemp` directory, created `O_EXCL`, mode 0600. Callismatic's
  writers create their own data directories (`mkdir(parents=True, exist_ok=True)`), so the new path
  is safe. This fix was dropped when `main` retired the vendored `apps/callismatic` (#623, merged into this branch on 2026-12-06); whether the same `/tmp` use exists in github.com/axxess-triaxis/callismatic is not checked here.

## What did not change

- **tar** (Dependabot, 3 high alerts): not overridden; the only fixed version is tar 8.0.0, an API
  rewrite. Handled with the dependency work on `fix/high-dependabot-sonar`.
- **jackson-databind** in `workers/opennlp/pom.xml`: left to Dependabot PR #600.
- The edits that were uncommitted in the shared worktree when this was written
  (`scripts/gitlab-mirror-push.mjs`, `scripts/investor-eod-sync.mjs`, `scripts/lib/lite-target.mjs` and
  others) are the PR owner's review fixes. They land in a later commit on this PR and are recorded in
  `docs/readiness/SCANNER_APP_CODE_FIXES_CLOSEOUT_2026_12_03.md`, not here.

## Closeout Evidence

Issue ID: open CodeQL and SonarCloud findings, 2026-12-03
PR: #618
Branch: `fix/codeql-sonar-app-code`, head `16485083`
Implementation commits: `0a9e88cf`, `dd3e17f9` (code); `16485083` (this document)

Verification result on head `16485083`: **none run locally by this author.** Local checks were run
on the shared worktree while another session was committing and editing it, so they correspond to
no commit and are not reported here as evidence for this head. The PR's CI run on `16485083` is
the verification. The PR owner records the local verification (typecheck, mobile typecheck, lint,
test and build counts), the regression tests written before each fix, and the CodeQL and SonarCloud
results on the PR in `docs/readiness/SCANNER_APP_CODE_FIXES_CLOSEOUT_2026_12_03.md`. That document,
not this one, is the evidence for the acceptance criteria below.

Acceptance criteria: CI green on the PR head apart from the named external failures below; the PR's
CodeQL run shows the 17 alerts fixed.

Errors hit this session:
- Error: local Vitest worker-start timeouts and two Node segmentation faults on this machine
  (about 48 s per worker start).
  Resolution: recorded as OPENNLP-E1 (fix in open PR #613); not evidence about this PR either way.
- Error: "pnpm Critical Vulnerability Gate" is expected to fail on GHSA-ghv9-86vm-4v8m (cross-spawn
  >=7.0.0 <7.1.0, lockfile 7.0.6 via apps/mobile > expo > @expo/cli). Not caused by this PR; the
  fixed version cannot install until 2026-12-05 18:48 UTC (7-day minimumReleaseAge). An earlier
  exemption is a founder decision. Owner: founder (see PR #619 comment 7376920556).
- Error: Vercel checks fail with "Account is blocked" (since 2026-11-30). Owner: founder.

Final status: Code complete -- code committed and PR open. Verification is recorded in
`docs/readiness/SCANNER_APP_CODE_FIXES_CLOSEOUT_2026_12_03.md`.

Decision outcome: no product or architecture decision was made in this document's session, so no
Decision Ledger entry is needed.
Remaining risk: the PR cannot be fully ready to merge while the two external failures stand.
Merge is left to the PR's owner under Merge When Ready.
