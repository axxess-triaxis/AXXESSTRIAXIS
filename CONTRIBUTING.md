# Contributing

Thanks for helping build AXXESS by Triaxis Ventures.

AXXESS is an enterprise product surface, so contributions should be careful, focused, and easy to review. Preserve existing functionality and visual language unless a task explicitly asks for a product or design change.

## Development Principles

- Preserve the established AXXESS UI language unless a design change is approved.
- Keep business logic outside route/page components when practical.
- Depend on service and repository interfaces rather than concrete implementations.
- Treat tenant isolation, RBAC, auditability, and data retention as product requirements.
- Prefer small, typed, testable changes over broad rewrites.
- Keep documentation current when behavior, setup, or deployment expectations change.

## Where the code lives (cloud only)

This repository exists only on GitHub (decision of 2026-12-06, `CLAUDE.md` "Cloud-Only Code and Fixed Cloud
Pipeline"). Do not clone it, check it out, pull or push it on a local machine, and do not deploy from one.
Work in a cloud session (Claude Code on the web or another cloud environment, Codex cloud). Inside that
session:

```bash
pnpm install
pnpm run dev
```

and open the session's preview of `/dashboard`.

## Required Checks

Run the full verification suite in your cloud session before opening a pull request; GitHub Actions runs it again
on the pull request, and that run is the gate:

```bash
pnpm run typecheck
pnpm --dir apps/mobile run typecheck
pnpm run lint
pnpm run test
pnpm run build
pnpm run supabase:verify
```

GitHub Actions runs `supabase:verify` only when a pull request changes `supabase/**` or the migration verifier. Auth, RBAC and tenant changes run it in the cloud session whatever paths they touch, and the PR records the result.

The convenience command below runs typecheck, lint, test and build in sequence. It does not run `pnpm --dir apps/mobile run typecheck` or `pnpm run supabase:verify`; run those two as well:

```bash
pnpm run ci
```

## Branching

Use short, focused branch names:

```text
feat/supabase-auth-shell
fix/dashboard-route-guard
docs/deployment-runbook
```

## Commit Style

Use concise, descriptive commits. Conventional Commit-style prefixes are preferred:

```text
feat(routing): add organization-protected route metadata
fix(dashboard): preserve KPI spacing during refactor
docs(security): document secret handling
```

## Pipeline

One path to production, no side doors: cloud session -> branch -> pull request -> GitHub Actions checks -> merge to
`main` -> hosted deploy -> live check against the deployed SHA. No direct push to `main`, and no deploy, release or
migration started from a local machine.

## Pull Requests

Pull requests should include:

- Clear summary of what changed and why.
- Linked issue or decision record when available.
- Screenshots or screen recordings for UI changes.
- Notes on RBAC, tenant, environment, or migration impact.
- Confirmation that required checks passed in CI on the pull request (not on a local machine).

## Practice Standards

Contributors and AI agents follow the standing rules in `CLAUDE.md`, including the "Paxel 9.5 Practice
Standards" (summary in `docs/readiness/GOVERNANCE_RULES.md`):

- State acceptance criteria before starting, and plan first.
- Start a bug fix with a regression test that fails.
- Close every error you hit, or record it with an ID and owner.
- When retrying, say what failed, what you think caused it, and what success looks like.
- Do not call a deploy done until a live check against the deployed SHA is recorded.
- Record an outcome, or a dated review, for each decision.
- If a gate is ever bypassed, fill in `docs/readiness/PRODUCTION_DEPLOY_EXCEPTION_POLICY.md` with the checks that
  passed, what is unverified, and the live check that decides the deploy is done.

## Security-sensitive Changes

Do not include real credentials, tenant data, production exports, API keys, or private certificates in commits. Use `.env.local` for local secrets and managed deployment secrets in hosted environments.
