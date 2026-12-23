# Recheck of the public security wording

Version 1.0, first issue. 24 December 2026. Done after #715 was merged. Self-assessed, with AI help. Not independent.

`SECURITY.md` on `main` was compared with the source code. The code was read; the live systems were not.

| Statement | What the code shows | Result |
|---|---|---|
| The audit log is not tamper-evident | The hash-chain module is not connected to audit writes | Matches |
| No live route uses the 8-tier permission matrix | Only the tenant guard and tests use its check | Matches |
| The tenant guard is used in document search | Called on documents indexed and on rows retrieved | Matches |
| Export and deletion requests store a plan; staff carry it out | Both routes build and store a plan | Matches |
| Second factor is not enforced at sign-in | A flag and routes exist; nothing requires it | Matches |
| No rate limiting on API routes | None found | Matches |
| Browser security headers are set | Five are set in `next.config.mjs` | Matches |
| `dependency-review` reports without blocking | `continue-on-error` is set | Matches until #724 is merged |
| Isolation tests are advisory | `continue-on-error` is set | Matches |

**One mismatch remains.** The admin Audit Logs panel lists an action that does not exist. #725 removes it. Rows CC2.1, A.8.5 and MEASURE 2.8 stay Partial until then.
