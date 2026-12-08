# Repo Governance Summary

This is a short, easy-to-find pointer document. **`CLAUDE.md` (repo root) is the canonical, authoritative
source for every rule below** -- this file exists only because Paxel's recommendation asked for the rules
to be "easier to find," not because they were previously missing. Do not let this file and `CLAUDE.md`
drift apart; if a rule changes, change it in `CLAUDE.md` first and update this summary to match.

## Standing Agent Governance Rules

Every issue must start with one of:
- read-only research, or
- an implementation plan, or
- a scoped sprint prompt

Every implementation must end with:
- tests
- lint
- typecheck
- build, when deploy-facing
- Playwright, when UI, routing, auth, onboarding, or dashboard behavior changes
- a closeout report (`docs/readiness/CLOSEOUT_TEMPLATE.md`)
- a readiness matrix update, when applicable (`docs/readiness/ACTIONABLES_READINESS_MATRIX.md`)

Claude and Codex may not commit or deploy without the required verification gates -- see
`docs/readiness/TEST_GOVERNANCE.md` for exactly which gates apply to which change type, and
`docs/readiness/PRODUCTION_DEPLOY_EXCEPTION_POLICY.md` for the only sanctioned way to proceed when a gate
is failing or unavailable.

Some Vercel statuses are missing or skipped by design (Vercel free-plan limit, 2026-11-26). These do not count
against "every check passed": on `docs/**` or `dependabot/**` PRs, no per-project Vercel status and a combined
Vercel status that stays pending; and `deploy-app` skipped while its variable is unset. The full list is in `docs/readiness/TEST_GOVERNANCE.md`. For `docs/**` PRs the
named exception in `CLAUDE.md` (Merge When Ready, condition 2) applies, checked by
`node scripts/docs-pr-vercel-skip.mjs <pr>`.

## Cloud-only code and the fixed pipeline (2026-12-06)

The code lives only on GitHub. Nobody clones, checks out, pulls, pushes, builds or deploys it on a local machine.
Every change follows one path: cloud session -> branch -> PR -> GitHub Actions checks (SonarCloud, CodeQL, audit) ->
merge to `main` -> hosted deploy -> live check against the deployed SHA. Full rule, deploy target (Render + Firebase)
and what is not built yet: `CLAUDE.md`, "Cloud-Only Code and Fixed Cloud Pipeline -- Standing Rule".

## MCP servers and skills from the marketplaces (2026-12-08)

When a task needs an MCP server, connector or skill, use the MCPmarket connector or the Claude plugin marketplace
first. Build one by hand only when neither has a fit, and say in the closeout what was searched. Marketplace items
are third-party code: same review, secret-handling and approval gates as any dependency. Full rule: `CLAUDE.md`,
"MCP and Skills from the Marketplaces -- Standing Rule". It is the umbrella rule for every Triaxis repository.

## Where each rule actually lives in `CLAUDE.md`

- **Mandatory Plan-First Sessions** -- `CLAUDE.md`, under "Mandatory Plan-First Sessions -- Standing Rule"
- **Decision Ledger** -- `CLAUDE.md`, under "Decision Ledger -- Standing Rule"; running table version at
  `docs/readiness/DECISION_OUTCOME_LEDGER.md`
- **Evidence Chain** (no inflated claims, no invented evidence, cite exact sources) -- `CLAUDE.md`, under
  "The Evidence Chain -- Standing Rule"
- **Verification Discipline** (standard suite, exact pass/fail counts) -- `CLAUDE.md`, under
  "Verification Discipline"
- **Production Gate Bypass** (five required elements before any bypass) -- `CLAUDE.md`, under
  "Production Gate Bypass -- Standing Rule"; fillable template at
  `docs/readiness/PRODUCTION_DEPLOY_EXCEPTION_POLICY.md`
- **Approval Load** (added 2026-11-25) -- `CLAUDE.md`, under "Approval Load -- Standing Rule": Auto-fix on
  without asking, reversible steps done without asking, approvals batched into one complete ask. Hosted
  migrations, production data, gate bypass and the rest of its list are still asked every time
- **Merge When Ready** (added 2026-11-25) -- `CLAUDE.md`, under "Merge When Ready -- Standing Rule": a PR that
  meets all five conditions is merged without waiting, one at a time, with a live check after each
- **Paxel 9.5 Practice Standards** (added 2026-11-01) -- `CLAUDE.md`, under "Paxel 9.5 Practice Standards --
  Standing Rule"; full plan, targets and measures at
  `docs/readiness/PAXEL_REPORT_28_BEHAVIORAL_ANALYSIS_2026_11_01.md`. In short:
  - close every error before a session ends (fixed and re-run, or recorded with an ID and owner);
  - no deploy is done without an independent live check recorded in the closeout;
  - bug fixes start with a regression test that fails first;
  - no bare retries: say what failed, the hypothesis, and the success check;
  - every prompt states acceptance criteria;
  - every decision and product insight gets an Outcome or `Pending, review by <date>` (at most 14 days),
    closed in a weekly pass;
  - plan-first in at least 95% of build sessions;
  - each piece of work runs in its own cloud session and branch; parallel agents get their own cloud session,
    brief and PR (was "own checkout" until 2026-12-06);
  - every gate bypass closeout includes the filled `docs/readiness/PRODUCTION_DEPLOY_EXCEPTION_POLICY.md`
    template (targeted checks passed, what is unverified, and the deciding live check), added after Report #29.

## Commit trailer convention (going forward, not retrofitted)

For commits tied to a tracked issue, add trailers to the commit body:

```
Issue: A-79
Plan: docs/readiness/A79_PLAN.md
Tests: Vitest 24/24, Playwright 6/6, lint pass, typecheck pass
Closeout: docs/readiness/A79_CLOSEOUT.md
Status: Live verified
```

Example full commit:

```
feat(lite): isolate workspace boundary

Issue: LITE-BOUNDARY-01
Plan: docs/readiness/AXXESS_LITE_WORKSPACE_BOUNDARY_PLAN.md
Tests: pnpm run lite:ci PASS, pnpm run typecheck PASS
Closeout: docs/readiness/AXXESS_LITE_WORKSPACE_BOUNDARY_CLOSEOUT.md
Status: Closed
```

This is **not applied retroactively** to this repo's existing 891 commits -- rewriting historical commit
messages would rewrite history on a shared, public, protected-`main` repository, which is exactly the
kind of destructive/hard-to-reverse operation this program's own git-safety rules exist to prevent. Apply
it going forward on new commits tied to a real, tracked issue.

## This governance scaffold (2026-08-20)

Added per the founder's direct request, itself based on Paxel's recommendation list: an evidence
join-table system (`docs/readiness/EVIDENCE_INDEX.md`), a controlled status vocabulary
(`docs/readiness/STATUS_TAXONOMY.md`), fixed templates for closeouts, deploy exceptions, and risky
approvals, and traceability tables for bugs, features, sprints, and claims. Full file list and scope
notes are in this session's summary; every new file states plainly where it is seeded with real,
verified data versus where historical backfill was deliberately not attempted (to avoid inventing
evidence for untracked past work, which the Evidence Chain rule itself prohibits).
