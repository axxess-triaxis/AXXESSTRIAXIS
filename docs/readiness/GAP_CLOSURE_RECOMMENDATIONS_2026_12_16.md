# Gap Closure Recommendations, 2026-12-16

Governed by: `CLAUDE.md`. Part of the gap-closure series (`GAP_CLOSURE_PLAN_2026_12_16.md`,
`GAP_CLOSURE_CLOSEOUT_2026_12_16.md`). This file covers the items that the task said to recommend, not change:
gap 2c (Deploy Production), gap 8 (stack overlap) and gap 9 (unrecorded decisions). **Nothing here was removed,
retargeted or changed.** Every claim cites a file, an API answer or a run; anything not checkable from this cloud
session is marked.

## 1. Deploy Production (gap 2c)

### Facts (2026-12-16)

- `.github/workflows/deploy-production.yml` deploys the app, investor and lite projects with
  `pnpm dlx vercel@65.9.0 ... deploy --prebuilt --prod`. Vercel has refused deploys since 2026-11-30 ("Account is
  blocked", `CLAUDE.md` Cloud-Only item 4).
- `render.yaml` defines three **staging** services (`axxess-landing-staging`, `axxess-investor-staging`,
  `axxess-lite-staging`), each `autoDeploy: false`, with no deploy hook. No production Render service exists in code.
- The migration plan `RENDER_FIREBASE_MIGRATION_PLAN_2026_12_01.md` was merged as PR #615 on 2026-12-06
  (merge commit `6896d5f4`). `CLAUDE.md` still calls it "not yet merged" (stale; see decision Q1 below).
- That plan, section 5: the `landing`, `investor`, `lite` and `beta` subdomains are Wix DNS `A` records to
  Vercel's `76.76.21.21`; the founder also named `go` and `staging` as still pointing to Vercel (founder-stated,
  source artifact needed: not visible in this repository). **The main-site DNS switch to a Cloudflare holding page,
  run in a separate session, does not move any of these subdomains**, so none of them comes back when it lands.
- Plan section 5 also notes that while Vercel is blocked, rolling DNS back to Vercel brings back the block page,
  not the site.

### Options

| Option | What it takes | Restores | Risk | Recommendation |
|---|---|---|---|---|
| A. Unblock the Vercel account | Founder resolves the account block (billing or support) | All current hosts at once, the existing workflow unchanged | Depends on Vercel; the founder ruled on 2026-12-01 that new deployments go to Render + Firebase | Only as a short bridge, if the ruling allows |
| B. Render web services for production, Supabase kept (plan steps 2 to 4) | New production services in `render.yaml` (or promote the staging ones), a deploy step in GitHub Actions (deploy hook secret per service), then the DNS moves in plan section 5 | `landing`, `investor`, `lite` once their DNS moves; `beta`, `go`, `staging` need their own records | Each DNS move is a founder console step; the Supabase project must be reachable (plan D2) | **Recommended next step.** It follows the founder's 2026-12-01 ruling, and the plan's steps 2 to 4 are independent of the larger auth and data move |
| C. Full Render + Firebase (plan steps 5 to 9) | Plan decisions D1 to D10, auth and storage move | Everything, off Supabase | Largest change; needs Blaze billing and a user re-login | After B, as the plan orders it |
| D. Leave as is | Nothing | Nothing | `Deploy Production` stays red on every `main` push; Merge When Ready keeps substituting "CI green" for a live check | Not recommended beyond the next decision |

Whichever option is chosen, `deploy-production.yml` should not be edited to point elsewhere until the target
exists and its secrets are set (founder steps), so the change ships as one reviewed PR with a live check.

## 2. Stack overlap (gap 8)

### UI libraries: MUI and Radix

- `package.json` declares `@mui/material` 9.5.0, `@mui/icons-material` 9.5.0, `@emotion/react` 11.14.0 and
  `@emotion/styled` 11.14.1. A search of `src`, `apps` and `packages` for imports from `@mui` or `@emotion` finds
  **0 files**. Radix (`@radix-ui/react-*`, 26 packages) is imported in **31 files** in `src`.
- **Recommendation: remove MUI and Emotion** in a separate PR (dependency removal plus lockfile, full suite and
  build). It is dead weight in installs and in the dependency-alert surface; nothing renders with it. Keep Radix.

### Vercel packages

- `@vercel/analytics` and `@vercel/speed-insights` are rendered in `src/app/layout.tsx` (`<Analytics />`,
  `<SpeedInsights />`). They only report on Vercel-hosted deployments; on Render they send nothing useful.
- The `vercel` CLI 65.9.0 is a dev dependency. It is the only path for `zod` 3.22.4 (1 high advisory with no 3.x
  fix, see PR #663) and one of the paths for the vulnerable `tar`, `minimatch` and `ws` versions.
- The CLI is still wired in: six `package.json` scripts (`vercel:link`, `vercel:whoami`, `vercel:env:pull`,
  `vercel:env:ls`, `vercel:deploy:preview`, `vercel:deploy:production`) and repository scripts such as
  `scripts/deploy-vercel.mjs` and `scripts/measure-vercel-deployments.mjs` call it. The deploy workflow itself uses
  `pnpm dlx vercel@65.9.0`, not the dev dependency.
- **Recommendation:** when production leaves Vercel (option B above), remove in one PR: the `vercel` CLI, the six
  `vercel:*` scripts, the Vercel-only scripts, `@vercel/analytics` and `@vercel/speed-insights`. Until then, keep
  them. PostHog already covers page views.

### Analytics: PostHog and Mixpanel

Covered in `docs/ANALYTICS_ACTIVATION.md` (PR #670): **keep PostHog, remove Mixpanel**.

### Review bots

What each bot did on this series' PRs (#661 to #675), read from the PR comments and check runs on 2026-12-16:

| Bot | Observed on these PRs | Overlaps with |
|---|---|---|
| SonarCloud | Ran on every PR; its quality gate caught two real issues in this series (new duplicated lines in #665, a path-traversal finding in #667), both fixed | CodeQL for security, CodeRabbit and Gitar for review |
| CodeRabbit | No review: "This repository does not receive automatic reviews because it has fewer than 10 stars" | SonarCloud, Gitar, Mergestorm |
| Gitar | Posted "You are using the Gitar free plan. Upgrade to unlock code review"; no review | CodeRabbit, Mergestorm |
| Mergestorm | "Reviews are paused": the account's 40 free monthly credits are used, resuming 2026-12-28 | CodeRabbit, Gitar |
| Repowise | A `repowise-bot` check run on each PR | not assessed in depth |

Earlier closeouts show CodeRabbit and Gitar did find real issues when they ran
(`DOCS_PR_VERCEL_STATUS_CLOSEOUT_2026_11_26.md`, "Review findings acted on").

**Recommendation:** keep **SonarCloud** (gate plus coverage once CI analysis is on, see the closeout) and
**CodeQL** (already a required check). Keep **one** AI reviewer, chosen by which plan the founder will pay for or
trigger by hand. CodeRabbit can still be triggered per PR with its checkbox; that costs nothing and has a track
record here. Uninstall the reviewers that only post plan notices. This is a GitHub App setting, a founder step; no
bot was removed in this pass.

## 3. Decisions (gap 9)

The report estimated about 45 unrecorded design decisions; its list is private and was not used. Below are only
decisions provable from code, configuration, commits or docs, found while closing gaps 1 to 8, that had no row in
`DECISION_OUTCOME_LEDGER.md` (checked with `grep` on 2026-12-16). Each is added to the ledger as a recorded,
existing decision with its evidence; none is a new decision made in this session.

| ID | Decision (as the code shows it) | Evidence |
|---|---|---|
| REC-1 | `main` requires six status checks: Build, Lint, Type Check; CodeQL (javascript-typescript); CodeQL (java-kotlin); Secret Scan; dependency-review; pnpm Critical Vulnerability Gate | GitHub ruleset "Main Protection Ruleset" (id 18886281), updated 2026-12-10 12:24 UTC, read through `rulesets/18886281` |
| REC-2 | New npm releases are not installed until 7 days old (`minimumReleaseAge: 10080`), with each exception and pin explained inline | `pnpm-workspace.yaml` line 28 and its override comments |
| REC-3 | The NLP classifier worker resolves Python packages only up to a fixed date (`exclude-newer`) | `workers/nlp-classifier/pyproject.toml` `[tool.uv]` |
| REC-4 | The tenant isolation workflow ships advisory (`continue-on-error: true`) for a rollout window; the same test files also run inside the required test step | `.github/workflows/security-isolation-tests.yml` lines 18 and 54; PR #669 adds a guard test |
| REC-5 | SonarCloud runs as automatic analysis, not from CI (no `sonar-project.properties`, no workflow) | repository tree; SonarCloud measures readable without a token |
| REC-6 | Named analytics events are off unless `NEXT_PUBLIC_ANALYTICS_PROVIDER` is set (unset means `noop`) | `src/services/analytics/providers.ts` `normalizeAnalyticsProvider` |
| REC-7 | Session replay is disabled in code only inside the native app; on the web it follows the PostHog project setting, with all text and inputs masked | `src/services/analytics/PostHogSessionReplayInit.tsx` |
| REC-8 | Stack E2E refuses to run unless the site and its bundle point at the staging Supabase project | `tests/stack/guard.ts` (`Refusing to run outside staging`) |

### Questions for the founder (not provable from the repository)

- **Q1.** `CLAUDE.md` says `main` has no required status checks and that PR #615 is not merged. Both are out of
  date (REC-1; #615 merged 2026-12-06). Update `CLAUDE.md`, which changes the Merge When Ready wording?
- **Q2.** Was MUI ever meant to be used, or is it safe to remove (section 2)?
- **Q3.** Which AI review bot, if any, should stay installed (section 2)?
- **Q4.** Should analytics get an explicit opt-in (cookie or consent banner), or is the onboarding notice enough?
  (`docs/ANALYTICS_ACTIVATION.md`)
- **Q5.** When should the tenant isolation workflow's advisory window end (REC-4)? It passed 39 of its last 40 runs.
- **Q6.** Which Deploy Production option (section 1)?
