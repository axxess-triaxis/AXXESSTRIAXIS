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
| `dependency-review` reports without blocking | `continue-on-error` is set | Matched at the time. #724 has since made it block, and `SECURITY.md` says so |
| Isolation tests are advisory | `continue-on-error` is set | Matches |

## Second recheck, same day

The first version of this page said one admin screen was wrong. **That was incomplete.** After #725, ten more admin pages were found with buttons that did nothing and a note saying they were wired. #728 disabled the buttons and labelled them "Not connected yet". Its two tests failed on the old code and pass now.

All product screens were then searched for claims about tamper evidence, certification, encryption, second factors and prompt approval. The only claims about missing controls are on the admin pages that now say they are not connected.

This was a search by keyword. The live screens were not viewed.
