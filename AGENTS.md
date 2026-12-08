# AGENTS.md

Guidance for AI coding agents (Claude Code, Codex, Copilot, Cursor and others) working in this repository.

## Purpose

AXXESS TRIaxis is the AI workspace for small organisations (tasks, documents, meetings, CRM and an AI assistant) with human approval for risky actions and an audit log. `CLAUDE.md` holds the full governance rules; this file routes other agents to them.

## Repository map

- `CLAUDE.md`: standing governance rules, verification gates and operating model: read it before any change
- `docs/readiness/`: test governance, deploy exception policy, evidence index, decision ledger
- `CONTRIBUTING.md`, `SECURITY.md`: contributor and security policy
- `apps/`, `packages/`: app and shared packages (monorepo)
- `scripts/`: release, sync and guard scripts

## Commands

```bash
pnpm install
pnpm run ci          # typecheck, lint (zero warnings), test, build
pnpm exec playwright test   # when UI, routing, auth, onboarding or dashboard behaviour changes
```

Auth specs skip unless `E2E_RUN_SEEDED=true` and demo-gated specs skip unless `NEXT_PUBLIC_AXXESS_DEMO_MODE=true`; see `tests/e2e/README.md` for the target and environment each needs, and check the run output for skipped tests in the area you changed.

## CI

GitHub Actions runs the CI, CodeQL, dependency review, secret scanning and release workflows; see `.github/workflows/`.

## Rules

- Follow every standing rule in `CLAUDE.md`; it overrides anything here.
- Do not commit or deploy without the verification gates in `docs/readiness/TEST_GOVERNANCE.md`.
- Work in this repository only; do not create parallel apps or repos.
- Private material belongs in `triaxis-private`, never here.
- Never commit secrets, tokens or `.env` files; document new variables by name only.
- Keep changes small and focused; match the style of the surrounding code.

## Further reading

- `CLAUDE.md`
- `docs/readiness/GOVERNANCE_RULES.md`
- `CONTRIBUTING.md`
