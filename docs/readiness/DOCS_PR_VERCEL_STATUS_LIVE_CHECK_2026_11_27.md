# Docs PR Vercel Status: Live Check (2026-11-27)

This docs-only PR shows how the Merge When Ready exception for `docs/**` PRs behaves on a real PR. The exception is added by PR #599 and recorded in `docs/readiness/DOCS_PR_VERCEL_STATUS_CLOSEOUT_2026_11_26.md`.

- Branch: `docs/vercel-status-exception-check`. It matches `docs/**`, so `vercel.json` creates no deployment for it.
- Changed files: this file only.

## Observed on this PR's head

The values below are filled in from the GitHub API after the PR was opened.

- Commit statuses on head `12a93977`, read 2026-12-06: only `Vercel Deployments – AXXESS TRIaxis powered by Triaxis Ventures`, `pending`, "Required and affected projects deploying", created 2026-11-27T04:47:46Z. No `Vercel – <project>` status. Every check run completed with success, except Supabase Preview, which was skipped.
- `node scripts/docs-pr-vercel-skip.mjs 601`, run from the #599 branch: `{"pr":601,"head":"12a93977166f26affce4604d1ba872b2094376f2","branch":"docs/vercel-status-exception-check","ok":true,"problems":[]}`, exit 0.
