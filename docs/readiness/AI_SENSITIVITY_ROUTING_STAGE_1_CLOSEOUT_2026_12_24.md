# AI sensitivity on every route, Stage 1: closeout (2026-12-24)

Version 1.0, first issue. Written with AI help. Not independently reviewed.

## Closeout Evidence

Issue ID: J11 (risk register), Stage 1 of 3
Title: Apply the sensitivity level on every AI route
Approved by: the founder, 2026-12-24
Implementation commits: `8ba6395c` (tests first), `8f3fbf01` (change), `08185a37` (correction after CI)
PR: #723
Branch: `feat/ai-sensitivity-routing-stage-1`, from `main` at `0a5ac224`

### What changed

- **Classifier:** a route can raise the sensitivity level of a request and can never lower it.
- **Knowledge answers:** the label of each source document is read first. If a source is restricted, or its label cannot be read, the reply is an extract from the documents and says that no outside model was used.
- **Follow-up questions:** earlier questions are sent with a follow-up. Earlier answers are not, because their sources are not known at that point.
- **Copilot:** each lookup result is checked before the next model call. If it may be restricted, the turn stops with an explanation and lists the steps already done.

### What users will notice

- More knowledge answers will be extracts instead of written answers. This includes text with flagged terms, some of which are ordinary health and HR words.
- Follow-up answers have less context, because earlier answers are no longer included.
- Copilot will sometimes stop and explain why.

### What did not change

No prompt, permission, setting, migration or stored data. Tenants whose policy allows restricted data to go to outside providers keep that option.

### Regression tests

CI, `Vitest coverage`:

- Tests before the change, commit `8ba6395c`: `Tests 12 failed | 3166 passed | 2 skipped (3180)`. All 12 were the new expectations.
- After, commit `08185a37`: `Tests 3178 passed | 2 skipped (3180)`, `Test Files 456 passed | 1 skipped (457)`.

Two existing tracing tests were changed on purpose. One expected a second model call that no longer happens. The other expected document labels to be read only when tracing was on; they are now always read.

### Verification

- CI on `08185a37`: build, lint and type check, both CodeQL scans, secret scan, dependency review, dependency audit, Playwright, the retrieval gate and SonarCloud all passed.
- CodeQL reported no open alerts on this pull request.
- One earlier run failed: the classifier worker reads the sensitivity levels from `types.ts`, and a refactor had changed how they were written. The refactor was undone.
- The Vercel previews failed because of the hosting account block. They are not required checks.

### What remains

- **Not proven live.** This has been tested in CI only.
- **It relies on labels.** A document that nobody has labelled is treated as internal.
- Better detection across languages (Stage 2) and supplier retention settings (Stage 3) are not started.
- The risk stays at 16, High, until those are done or a live check supports a lower score.

### Rollback

Revert the merge commit. No data or settings need to be restored.
