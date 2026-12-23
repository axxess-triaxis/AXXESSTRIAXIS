# CodeQL alert closeout, 24 December 2026

Version 1.0, first issue. Checked against `main` at `0a5ac22`.

**Result:** all 9 open CodeQL alerts on `main` were closed with a written reason. No product code changed.

## Already fixed: 7 alerts

[PR #618](https://github.com/axxess-triaxis/AXXESSTRIAXIS/pull/618) had already fixed these. The current scan has marked them fixed since `96812503`. They still showed as open under an older scan label, last used at `5cd5fecd`. That label no longer runs, so nothing would have closed them.

| Alert | File | Finding | Current code |
|---|---|---|---|
| #27 | `src/services/rag/tenantRagWorkflow.ts` | Unused starting value | The value is now set once |
| #28 | `scripts/validate-lite-mobile-target.mjs` | Loose check of a web address | The host is compared exactly; a look-alike host was refused |
| #31 | `scripts/mcp-live-test.mjs` | Check that was always true | The result now depends on every step |
| #40 | `src/features/analytics/AnalyticsSection.tsx` | Only the first `$` removed | `money.ts` removes every `$`, comma and M, and has a test |
| #41 | `src/features/analytics/AnalyticsSection.tsx` | Only the first `$` removed | `money.ts` removes every `$`, comma and M, and has a test |
| #42 | `src/features/analytics/AnalyticsSection.tsx` | Only the first `$` removed | `money.ts` removes every `$`, comma and M, and has a test |
| #43 | `src/features/analytics/AnalyticsSection.tsx` | Only the first `$` removed | `money.ts` removes every `$`, comma and M, and has a test |

## Reviewed and closed without a code change: 2 alerts

The current scan still reports these. Both describe what the script is meant to do.

| Alert | File | Finding | Why it was closed |
|---|---|---|---|
| #26 | `scripts/linear-sync.mjs` | File data sent over the network | Intended. Fixed file, fixed address, cleaned and shortened titles |
| #64 | `scripts/sync-suite-kit.mjs` | Network data written to a file | Checked against a pinned hash before writing. All four saved files matched, and an altered copy did not |

GitHub reason: #64 is "false positive" and the others are "won't fix". GitHub has no "already fixed" reason, so each of the 7 says so in its comment.

## What was checked

- The scan history of every alert, by label and commit.
- The current code at each flagged place.
- The address check, title cleaning and file hashes were run on the current code.
- After closing, GitHub listed no open CodeQL alerts on `main`.

## Limits

- Closing an alert hides it; it does not prove the code is safe.
- `linear-sync.mjs` has never been run against a real Linear workspace.
- SonarCloud and dependency alerts were not part of this work.

## When to reopen

- **#26:** the script starts to read another file or send more than a title.
- **#64:** the hash check is removed, or file names stop coming from the fixed list.

Any alert can be reopened from its page in GitHub.
