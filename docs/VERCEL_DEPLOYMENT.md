# Vercel Deployment

AXXESS web remains a root-level Next.js app. Do not set the Vercel root directory to `apps/web`.

## Build Settings

- Framework: Next.js
- Install: `pnpm install --frozen-lockfile`
- Build: `pnpm run build`
- Dev: `pnpm run dev`

`vercel.json` preserves this root deployment path.

## Who deploys what (2026-11-26)

The account is on Vercel's free plan: at most 100 deployments a day, counted across every project
on the account. Every Vercel project below uses Root Directory `.`, so the one root `vercel.json`
applies to all of them. On 2026-11-25 this repository alone made 144 deployments, and a production
deploy was refused. The full measurement is in
`docs/readiness/VERCEL_DEPLOY_BUDGET_CLOSEOUT_2026_11_26.md`.

| Project | Domain | Production deployed by | Previews |
|---|---|---|---|
| `triaxis-www-frontend-import` | landing.triaxisventures.com, staging.triaxisventures.com (branch `staging`) | Vercel Git integration on `main` | Every branch except `dependabot/**` and `docs/**` |
| `triaxis-product-investor-demo` | investor.triaxisventures.com | `deploy-production.yml` job `deploy-investor-demo`, plus `eod-investor-sync.yml` | Git integration until the founder disconnects Git on this project, then none |
| `triaxis-product-lite-web` | lite.triaxisventures.com | `deploy-production.yml` job `deploy-lite` | None (not Git-connected) |
| `axxesstriaxis` | beta.triaxisventures.com | Vercel Git integration on `main`. After the founder disconnects Git and sets `VERCEL_APP_DEPLOY_VIA_CLI=true`, the `deploy-app` job instead | Git integration until Git is disconnected, then none |

The rules behind this table:

- `vercel.json` `git.deploymentEnabled` turns off Git deployments for `dependabot/**` and `docs/**`
  branches. No deployment is created for them at all, so they get no per-project Vercel status on the
  PR. Vercel still posts the combined status `Vercel Deployments – AXXESS TRIaxis powered by Triaxis Ventures` as
  pending, and it never resolves; `docs/readiness/TEST_GOVERNANCE.md` treats that as a usual skip on
  these two branch patterns only. For `docs/**` PRs, `CLAUDE.md` (Merge When Ready, condition 2) also
  requires `node scripts/docs-pr-vercel-skip.mjs <pr>`, run from a checkout of current `main`, never the PR's own checkout, to print `"ok":true`
  (`docs/readiness/DOCS_PR_VERCEL_STATUS_CLOSEOUT_2026_11_26.md`).
- Do not add an `ignoreCommand` to save deployments. Vercel's documentation says canceled builds
  still count as full deployments.
- Each production site is built once per merge. Landing is built by Git integration only, because it
  also serves the `staging` branch domain that `stack-e2e.yml` tests.
- To check the count, run `node scripts/measure-vercel-deployments.mjs --days 7`.

## Required Environment Variables

Public:

- `NEXT_PUBLIC_APP_URL`
- `NEXT_PUBLIC_AXXESS_AUTH_SHELL`
- `NEXT_PUBLIC_AXXESS_DEMO_MODE`
- `NEXT_PUBLIC_AXXESS_APP_VERSION`
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `NEXT_PUBLIC_ANALYTICS_PROVIDER`
- `NEXT_PUBLIC_POSTHOG_KEY`
- `NEXT_PUBLIC_POSTHOG_HOST`
- `NEXT_PUBLIC_MIXPANEL_TOKEN`
- `NEXT_PUBLIC_ANALYTICS_DISABLED`

Production and beta deployments must set:

```text
NEXT_PUBLIC_AXXESS_AUTH_SHELL=true
NEXT_PUBLIC_AXXESS_DEMO_MODE=false
```

`NEXT_PUBLIC_AXXESS_AUTH_SHELL=false` is only for local mock-RBAC UI development. If it is used on a deployed beta, the browser can render a mock authenticated user while server routes correctly reject every tenant-scoped request with `401`.

As of the 2026-07-22 beta auth remediation, both the client feature flag (`src/config/featureFlags.ts`) and the edge route guard (`src/proxy.ts`, renamed from `src/middleware.ts` in Sprint 5 per Next.js 16's middleware-to-proxy migration) treat this variable as production-safe by default: an unset value now behaves as `true` (real Supabase auth required), not `false`. Setting it explicitly on every deployed environment remains required policy — do not rely on the safe default in place of an explicit `NEXT_PUBLIC_AXXESS_AUTH_SHELL=true` in Vercel project settings. As of Sprint 5, both variables are also confirmed explicitly set on the live Vercel production environment (previously they were unset, relying only on the code default).

Server-only:

- `SUPABASE_SERVICE_ROLE_KEY`
- `AXXESS_KMS_KEY_ALIAS`
- `AXXESS_AUDIT_HASH_SALT`
- AI provider keys where enabled

Never expose service-role or provider secret keys through `NEXT_PUBLIC_*`.

## Demo Mode

Use `NEXT_PUBLIC_AXXESS_DEMO_MODE=true` for investor preview deployments only. Keep it `false` for production tenants.

The investor preview login remains available through:

```text
investor.preview@axxess.demo
preview
```

That path intentionally enables Demo Mode. It must not be confused with live tenant authentication.

## Security Headers

`next.config.mjs` disables the powered-by header and sets CSP, Referrer Policy, X-Content-Type-Options, X-Frame-Options, and Permissions-Policy.

## CLI-Based Deployment (GitHub-independent)

Vercel's normal mode connects a project to a Git provider so every push/merge triggers a build.
That path is unavailable whenever the connected Git host is down or restricted (this repo hit
exactly that: the original GitHub account was suspended mid-project, `git push`/`git fetch`
returning "Your account is suspended"). The Vercel CLI deploys directly from the local working
tree instead -- no Git host in the loop at all.

### One-time setup

```bash
npx vercel login        # only if `npx vercel whoami` doesn't already show a logged-in account
pnpm run vercel:link    # interactive first time; writes .vercel/project.json (gitignored)
```

`vercel link` only needs to run once per machine per project. It's already been run for this repo
against the `axxesstriaxis` project (team `axxess-tri-axis-powered-by-triaxis-ventures`) -- confirm
with `pnpm run vercel:whoami` and check `.vercel/project.json` exists before assuming it's needed again.

### Deploying

```bash
pnpm run vercel:deploy:preview      # preview deploy, runs typecheck/lint/test first
pnpm run vercel:deploy:production   # production deploy (--prod), same checks first
```

Both wrap `scripts/deploy-vercel.mjs`, which:

1. Confirms `.vercel/project.json` exists (fails fast with a clear message otherwise).
2. Runs `pnpm run typecheck`, `pnpm run lint`, `pnpm run test` (skip with `--skip-checks` for a
   fast iteration loop -- never skip before a production deploy).
3. Calls `vercel deploy` (preview) or `vercel deploy --prod` (production) directly against the
   linked project and prints the resulting URL.

This deploys whatever is in the local working tree at the moment the command runs, including
uncommitted changes -- deliberately, since the entire point is not depending on a commit having
reached any particular Git remote first. Commit as normal for version history, but the deploy
itself doesn't require it.

### Environment variables

CLI deploys still read the environment variables configured on the Vercel project itself (Project
Settings -> Environment Variables in the dashboard, or `vercel env add <NAME> <environment>` from
the CLI) -- they are not read from local `.env.local`. Use:

```bash
pnpm run vercel:env:ls      # list configured variables per environment
pnpm run vercel:env:pull    # pull production values into .env.local for local testing
```

See `docs/ENVIRONMENT_VARIABLES.md` for the full variable checklist across every target, including
which of the variables in this document's "Required Environment Variables" section above must be
set directly on the Vercel project (they are not derived from anything else).

### Rollback

```bash
npx vercel ls axxesstriaxis          # list recent deployments and their URLs
npx vercel promote <deployment-url>  # re-promote a prior deployment to production
```

No Git revert is required to roll back a bad production deploy -- promoting an earlier deployment
is immediate and independent of any Git host.
