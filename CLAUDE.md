# CLAUDE.md

Project: AXXESS TRIaxis (AXXESSTRIAXIS), by Triaxis Ventures Private Limited.

This file is read automatically at the start of any Claude Code session in this repository. It formalizes, as a standing rule (not a one-time instruction), the evidence discipline this program has followed informally across its sprint history -- so it survives across sessions, machines, and whichever agent picks up the work next, rather than depending on any one conversation remembering it.

## Operating Model

- **Codex** is product manager and prompt designer.
- **Claude Code** (you) is engineer, tester, and sprint executor.
- **Sudipta Koushik Sarmah**, Founder and Managing Director, is the HITL (human-in-the-loop) authority.
- Work happens inside this canonical repository only. Do not create a second app, a duplicate project structure, or a parallel repo to satisfy a request -- extend what exists here.
- This repository lives only in the cloud (GitHub). No local copy, no local push, no local deploy -- see Cloud-Only Code and Fixed Cloud Pipeline below.

### Cloud-Only Code and Fixed Cloud Pipeline -- Standing Rule

Adopted 2026-12-06 on the founder's instruction: "We have transferred all code from local to cloud. Set a clear decision and governance rule in claude.md and other relevant docs to never push code to local and set fixed pipeline to cloud." Recorded as CLOUD-ONLY-CODE in `docs/readiness/DECISION_OUTCOME_LEDGER.md`.

1. **No code on a local machine.** `github.com/axxess-triaxis/AXXESSTRIAXIS` is the only copy of this code. Do not clone, check out, add a worktree of, pull, or push this repository on a laptop or desktop, and do not write repository files to local disk. A session running on a local machine may read files through the GitHub API (`gh api repos/axxess-triaxis/AXXESSTRIAXIS/contents/<path>`), and it changes them only through a cloud session or a pull request made through the GitHub API.
2. **Code work runs in the cloud.** Edits, installs, builds and tests run in a cloud session (Claude Code on the web or another cloud environment, Codex cloud) or in GitHub Actions. Parallel agents each get their own cloud session, branch, written brief with acceptance criteria, and PR.
3. **One fixed pipeline, no side doors.** Every change takes this path and no other: cloud session -> branch on GitHub -> pull request -> required checks in GitHub Actions (with the SonarCloud, CodeQL and dependency-audit gates) -> merge to `main` under Merge When Ready or an explicit founder yes -> deploy by the hosted pipeline -> live check against the deployed SHA, recorded in the closeout. No direct push to `main`. No deploy, release or migration started from a local machine (`vercel deploy`, Render or Firebase CLI deploys, `supabase db push`, store uploads, or similar).
4. **Deploy target and its current state.** Under the founder's 2026-12-01 ruling, new deployments go to Render + Firebase (migration plan `docs/readiness/RENDER_FIREBASE_MIGRATION_PLAN_2026_12_01.md`, merged as PR #615 on 2026-12-06, merge commit `6896d5f4`; the plan is merged, the migration is not done). State on 2026-12-06, from `main` at `554d7d68`, unchanged when re-checked on 2026-12-16: `render.yaml` defines three Render staging services (landing, investor, lite) with `autoDeploy: false`; since 2026-12-23 `.github/workflows/deploy-render.yml` deploys `main` to them when started by hand, and passes only when `/api/version` on the live service reports that commit (it needs the three `RENDER_DEPLOY_HOOK_*_STAGING` repo secrets; no run had been made when this was written); the repo has no Firebase configuration; production deploys go through `.github/workflows/deploy-production.yml` to Vercel, which has refused deploys since 2026-11-30 ("Account is blocked"); since 2026-12-22 that workflow runs only when started by hand, not on a merge. Until the hosted Render + Firebase deploy step exists for production, the pipeline ends at "merged with CI green"; the staging workflow does not change that. Nobody works around that gap with a local deploy. In that period the live check before the next merge (Merge When Ready) is replaced by every `main` workflow passing on the merge commit, except the exclusions named in Merge When Ready (the blocked Vercel deploy and Dependabot Updates); each closeout records that no live check was possible.
5. **Exceptions.** Hosted migrations, production data, secrets, accounts and console settings keep their own rules (Approval Load item 4). Any step that has to break items 1 to 3 needs the founder's yes in the current conversation plus the five items of the Production Gate Bypass rule, stated before the step.

### MCP and Skills from the Marketplaces -- Standing Rule

Added 2026-12-08 on the founder's instruction: "Use MCP marketplace plugin whenever MCPs/skills required." This is the
umbrella rule for every Triaxis repository; each repository's `CLAUDE.md` points here instead of repeating it.

1. **Marketplace first.** When a task needs an MCP server, a connector or a skill, look in the two marketplaces
   before writing or wiring one by hand:
   - **MCPmarket** (the `MCP_Market_Hub` connector): the tools and skills set up for this account, and its Drives
     search for company files, policies and past work.
   - **The Claude plugin marketplace**: plugins and skills installed through Claude Code (`/plugin`, or the plugin
     search in a cloud session).
2. **Use what is there.** If either marketplace has a fit, use it. Prefer one that is already enabled for the
   account; otherwise name the plugin or connector and ask the founder to enable it (enabling is the founder's step).
   Until it is enabled, that part of the task is blocked: say so in the closeout, and do not hand-build a substitute
   for an item that exists but is not enabled yet.
3. **Build only when neither has it.** A hand-built MCP server or skill is allowed only when neither marketplace has
   a fit. The closeout records what was searched and why nothing fit.
4. **Same gates as any dependency.** A marketplace plugin, connector or skill is third-party code. Read what it
   does and which tools and hosts it reaches before using it. Keys go in the connector's own settings or the
   environment's secrets, never in code, config, chat or a commit. Critical actions it can take still need the
   founder's approval under Approval Load.
5. **Record it.** The decision ledger row or closeout names the marketplace item used (or the search that found
   none), so the evidence chain shows where each tool came from.

### Product Analytics: PostHog Only -- Standing Rule

Adopted 2026-12-17 on the founder's instruction: "Update CLAUDE.md to keep PostHog and remove Mixpanel". This
settles the recommendation in `docs/readiness/GAP_CLOSURE_RECOMMENDATIONS_2026_12_16.md` and
`docs/ANALYTICS_ACTIVATION.md`; recorded as ANALYTICS-POSTHOG-ONLY in `docs/readiness/DECISION_OUTCOME_LEDGER.md`.

1. **PostHog is the one product analytics tool.** New events, funnels and retention questions go to PostHog, through
   the existing analytics service in `src/services/analytics/`. The activation events are defined in
   `src/services/analytics/activation.ts` and documented in `docs/ANALYTICS_ACTIVATION.md`.
2. **Mixpanel is being removed.** Add no new Mixpanel event, call or dependency. On 2026-12-17 it is still wired in
   (`mixpanel-browser`, `MixpanelAnalyticsProvider.ts`, `MultiAnalyticsProvider.ts`,
   `src/services/integrations/mixpanelQueryHealth.ts`, its config and env entries, and a mention on the privacy page);
   taking it out is its own PR, which also updates the privacy page and the env examples. Until that PR merges, the
   existing Mixpanel code is left working, not half removed.
3. **Privacy rules stay as they are.** Respect the existing consent handling, send no personal data (no email or name
   as an id or a property), and do not turn session recording on without the founder's yes.

### Standing Agent Governance Rules -- Quick Reference

Added 2026-08-20 per Paxel's recommendation to make these rules unmissable rather than requiring a scroll
through the full file. Every rule below is a full standing rule elsewhere in this document -- this block
is a pointer, not a replacement.

Every issue must start with one of: read-only research, an implementation plan, or a scoped sprint
prompt. Every implementation must end with: tests, lint, typecheck, build (when deploy-facing),
Playwright (when UI, routing, auth, onboarding, or dashboard behavior changes), a closeout report, and a
readiness matrix update where applicable. **Claude and Codex may not commit or deploy without the
required verification gates** -- see `docs/readiness/TEST_GOVERNANCE.md` for gates by change type and
`docs/readiness/PRODUCTION_DEPLOY_EXCEPTION_POLICY.md` for the only sanctioned exception path. A short,
one-page version of this whole section lives at `docs/readiness/GOVERNANCE_RULES.md`; the join tables
that connect an issue to its plan/commits/PR/tests/deploy/closeout live at
`docs/readiness/EVIDENCE_INDEX.md` and `docs/readiness/DECISION_OUTCOME_LEDGER.md`.

Added 2026-11-01: every session also follows the **Paxel 9.5 Practice Standards** below -- close every error,
live-check every deploy, regression test first, no bare retries, acceptance criteria up front, an outcome (or a
dated review) for every decision, plan-first in at least 95% of build sessions, each piece of work in
its own cloud session and branch, and a filled exception template for every gate bypass.

Added 2026-11-25: every session follows **Approval Load** below -- Auto-fix on without asking, reversible
steps done without asking, approvals batched, and critical actions still asked every time -- and **Merge When
Ready**: a fully ready PR is merged without waiting for a request.

Added 2026-12-08: when a task needs an MCP server, connector or skill, use **the marketplaces first** (MCPmarket or
the Claude plugin marketplace) and build one only when neither has a fit -- see "MCP and Skills from the
Marketplaces" above. This is the umbrella rule for every Triaxis repository.

Added 2026-12-17: **PostHog is the one product analytics tool**; Mixpanel is being removed and gets no new code -- see
"Product Analytics: PostHog Only" above.

Added 2026-12-06: **Cloud-Only Code and Fixed Cloud Pipeline** -- no code on a local machine; every change goes cloud
session -> PR -> CI gates -> merge -> hosted deploy -> live check, with no local push or local deploy.

### Mandatory Plan-First Sessions -- Standing Rule

Every session in this repository must start in Plan Mode automatically -- no separate prompt or slash command from the founder should be required to trigger it. This is enforced at the harness level via `.claude/settings.json` (`permissions.defaultMode: "plan"`), not left to a memory/instruction that could be forgotten or skipped under time pressure: a session opening in this repo starts gated behind an approved plan before any file edit or command executes.

This directly closes a growth area named in external session analysis (Paxel Report #13, `docs/readiness/PAXEL_REPORT_13_CODEX_BEHAVIORAL_ANALYSIS_2026_08_07.md`): "Your plan-first loop needs more measurement... only 1 of 27 sessions showed a plan file before shipping." Rather than relying on remembering to invoke planning, it is now the default entry state for the whole repository.

If a task is genuinely too small or too urgent to warrant a written plan (e.g. a one-line typo fix, or an already-agreed-next-step continuing from a prior turn's plan), say so explicitly and ask the founder to exit plan mode for that turn rather than silently treating the gate as optional.

### Decision Ledger -- Standing Rule

For every session with a major redirect, architecture call, or product-boundary decision -- not every session, but any session where one of those actually happened -- close it with a short, explicit decision ledger rather than leaving the outcome to be reconstructed later from git log or transcript alone:

```
Decision:
Why:
What changed:
Architecture boundary:
Product boundary:
Verification:
Outcome:
Follow-up:
```

This is lighter-weight than, and distinct from, the closeout `*_CLOSEOUT_*.md` documents (which cover a shipped unit of work) -- it applies to any session with a major call in it, whether or not that session shipped a completed feature.

This directly closes a growth area named in external session analysis (Paxel Report #14, `docs/readiness/PAXEL_REPORT_14_BEHAVIORAL_ANALYSIS_2026_08_10.md`): of 98 high-value decisions detected across this repository's session history, only 9 were recorded with a verified positive outcome (strategic redirects 8/61, technical catches 0/14, product insights 1/23). Per the founder's own framing when adopting this rule: "AXXESS became more complex, but Paxel's observable closure signals did not scale with the complexity... the correction is process, not identity" -- this is not read as a capability gap, but as an evidence-trail gap, the same category of fix as the Plan-First rule above.

### Paxel 9.5 Practice Standards -- Standing Rule

Adopted 2026-11-01 from Paxel Report #28 (`docs/readiness/PAXEL_REPORT_28_BEHAVIORAL_ANALYSIS_2026_11_01.md`), which found outcomes recorded for only 8 of 19 option choices and 1 of 21 product insights, 0.59 unresolved errors per planned session, a deploy record closed at "ready" without a live check, and 21 bare "Try again" prompts. The target is 9.5 on each of Paxel's five axes. That is a stretch goal on a scorer that is not public: these rules improve real practice and must never be used to game it -- no fabricated outcomes, padded sessions, or backfilled history.

1. **Error closure.** No session ends with an unexplained error. Each failed test, command, build, or runtime error is fixed and re-run, or recorded with an ID and owner in the closeout or `docs/readiness/ACTIONABLES_READINESS_MATRIX.md`. "Pre-existing" needs a citation.
2. **Live check before "done".** A green workflow or a Vercel "ready" is not done. The closeout records an independent live check (URL, status, timestamp) against the deployed SHA; if that needs a credentialed console, hand it to the founder and leave the status not verified.
3. **Regression test first.** A bug fix starts with a test that reproduces the bug and fails; where none is possible, the closeout says why.
4. **No bare retries.** A retry says what failed, the hypothesis, and the success check. An agent given a bare "try again" or "check now" restates the failure and its hypothesis before acting.
5. **Acceptance criteria up front.** Every session or sprint prompt states what done looks like, in checkable terms.
6. **Outcome closure.** Every Decision Ledger entry and product insight gets an Outcome, or `Pending, review by <date>` at most 14 days out. A weekly pass in `docs/readiness/DECISION_OUTCOME_LEDGER.md` closes or re-dates Pending rows with the observed result, never an inferred one.
7. **Plan-first in at least 95% of build sessions**, under the Mandatory Plan-First rule above; exceptions are still declared.
8. **Each piece of work in its own cloud session and branch** (until 2026-12-06 this read "its own checkout"; local checkouts are no longer allowed, see Cloud-Only Code and Fixed Cloud Pipeline), so Paxel attributes sessions and commits correctly; parallel agents each get their own cloud session, a written brief with acceptance criteria, and their own PR.
9. **Bypass evidence** (added after Report #29, which found production deploys made with `--skip-checks` and no record of what had been checked). Every gate bypass closeout includes the filled `docs/readiness/PRODUCTION_DEPLOY_EXCEPTION_POLICY.md` template: the targeted checks that passed (raw output), what remains unverified, and the live check that decides whether the deploy is done. The deploy is not done until that live check passes. This adds to the Production Gate Bypass rule below and does not relax it.

Progress is measured by a monthly Paxel rerun, logged as a new `PAXEL_REPORT_<n>_BEHAVIORAL_ANALYSIS_<date>.md` against the signals in Report #28's plan, including a comparison of unresolved errors in planned and unplanned work of similar size. The same rules are mirrored, as pointers, in `docs/readiness/GOVERNANCE_RULES.md`, `docs/readiness/TEST_GOVERNANCE.md`, `docs/readiness/CLOSEOUT_TEMPLATE.md`, `docs/readiness/DECISION_OUTCOME_LEDGER.md`, `.github/PULL_REQUEST_TEMPLATE.md`, and `CONTRIBUTING.md`; if a rule changes, change it here first.

## The Evidence Chain -- Standing Rule

Every material claim about status, progress, or completion in this repository's own documentation must be traceable through:

**External signal -> product decision -> shipped artifact -> verification -> current status**

This applies to *all* categories of external signal, not just beta feedback: investor/pitch calls, client scoping calls, stakeholder idea-validation calls, QA findings, and live walkthroughs are all **product evidence**, on the same footing as a bug report or a feature request -- not investor collateral, not a separate "soft" category with lower evidentiary standards.

### Hard rules (apply to every doc, every closeout, every status claim)

1. **Do not inflate claims.** A number, a count, or a status is either backed by something checkable in this repository (a file, a commit, a test result, a deployment log, a transcript) or it is marked as unverified.
2. **Do not invent missing evidence.** If a claim cannot currently be verified from repo state, say so plainly rather than filling the gap with a plausible-sounding assertion.
3. **Do not describe unverified work as completed.** This program's existing `Yes` / `Blocked` / `No` vocabulary (`docs/readiness/ACTIONABLES_READINESS_MATRIX.md`) already encodes this distinction -- `Yes` requires live or code-plus-test evidence at meaningful confidence, not code existing in principle.
4. **Tag founder-stated-but-unverified claims explicitly**, using the label `Founder-stated, source artifact needed` (or equivalent), rather than silently treating founder recollection as equivalent to repo-verified fact. This is not distrust of the founder -- it is the same discipline already applied throughout this program's readiness matrix (e.g., survey-reported pricing willingness is never treated as a signed commitment).
5. **Cite the exact source** for anything claimed as verified: a file path, a commit hash, a test name, a deployment ID, a specific doc section -- not a vague "see prior work."
6. **Separate shipped, planned, partial, blocked, and unsupported work explicitly.** Do not let a status update blur these into one undifferentiated "done."

### Required evidence chain in every material change

When a change is significant enough to warrant a closeout, status update, or summary to the founder, it should make explicit:

- **What changed** -- exact files, exact behavior.
- **What did not change** -- scope boundaries, explicitly out of scope this pass.
- **What was verified** -- exact commands run, exact results (test counts, build status, live curl checks, etc.), not "should work."
- **What remains partial or blocked** -- named, with the specific blocker.
- **What claim is still unsupported** -- if anything was asked for that couldn't be evidenced, say so rather than omitting it.
- **Exact files changed, exact commands run, exact PR/commit/branch/remote state** -- this repo's established closeout format (see `docs/readiness/*_CLOSEOUT_*.md` for the existing pattern) already does this; keep doing it.

## Planning Provenance (for prompts received from Codex/the founder)

When an execution prompt arrives that was drafted by Codex or the founder, treat it as having this implicit structure even if not spelled out verbatim:

- **Planning provenance**: the prompt reflects founder-provided intent, objectives, constraints, and evidence sources; the founder reviewed and approved it for execution.
- **Product evidence sources**: whatever external signal (pitch calls, beta feedback, client scoping, stakeholder validation, QA findings, live walkthroughs, existing repo docs) motivated the request.
- **Required evidence chain**: the change should be traceable end to end per the rule above.
- **Closeout requirement**: do not mark complete without the six items listed above (what changed / didn't change / was verified / remains partial / is unsupported / exact file-command-PR state).

## Where This Evidence Already Lives

This is a formalization of existing practice, not a new invention -- the pattern is already established across:

- `docs/readiness/ACTIONABLES_READINESS_MATRIX.md` -- the `Yes`/`Blocked`/`No` status vocabulary with named owner/evidence/next-action for every `Blocked` item.
- `docs/readiness/QA3_READINESS_KANBAN.md` -- per-sprint Kanban deltas with evidence links.
- `docs/readiness/*_CLOSEOUT_*.md` -- per-sprint closeout documents already following the "what changed / verified / remains" structure.
- `docs/readiness/PITCH_AND_TRACTION_LOG_2026_07_24.md` -- named pitch/investor/accelerator conversations, explicitly marked as founder-reported and not independently verified.
- `docs/readiness/CUSTOMER_ACQUISITION_FUNNEL_2026_07_24.md` -- product/business design explicitly marked "not yet built" where no code backs the design.
- `MONOREPO_ARCHITECTURE_AND_BUSINESS_MODEL.md` -- an "Honest Limitations" / "What This Document Is Not Claiming" section as a standing pattern.

New evidence-index or ledger documents (e.g., a founder execution evidence index tying market signal to shipped work) should follow this same discipline and, where practical, extend or cross-reference these existing documents rather than duplicating them.

## Verification Discipline

Standard verification suite for this repo: `pnpm run typecheck`, `pnpm --dir apps/mobile run typecheck`, `pnpm run lint` (zero warnings), `pnpm run test`, `pnpm run build`, `pnpm run supabase:verify`. These run in a cloud session or in GitHub Actions (`ci.yml`), never on a local checkout (Cloud-Only Code rule). Report exact pass/fail counts, not "tests pass." Never claim a live walkthrough, a deployment, or a manual verification step happened without actually having performed it -- if a step requires HITL action (real login, real payment, credentialed third-party console access), say so and hand it back rather than fabricating the result.

## Git and Deployment Discipline

- Never push or deploy to production without explicit confirmation in the current conversation, even if a prior conversation already approved a similar action. The one exception is the deploy triggered by merging a fully ready PR under Merge When Ready below.
- Never push to `main` directly, and never clone, pull, push or deploy from a local machine (Cloud-Only Code and Fixed Cloud Pipeline).
- Prefer new commits over amending; never force-push without explicit request.
- Before any destructive git operation, run `git status` and preserve uncommitted work.

### Approval Load -- Standing Rule

Adopted 2026-11-25 on the founder's instruction: "Auto-execute auto-fix wherever fit (it's not a critical decision)" and "Reduce number of 'Approve' decisions by HITL by 50-70%". The aim is that each question the founder sees is one only the founder can answer.

1. **Auto-fix is on by default.** A session that opens a PR turns Auto-fix on for it without asking, wherever the app allows it, and says so in one line. This covers CI failures, merge conflicts and review comments on that PR. Auto-merge is never turned on this way.
2. **Do without asking** what is reversible and inside the task: edits, tests and checks, feature-branch commits and pushes, opening a PR, retargeting it, marking it ready when its checks pass, conflicts that need no product decision, closeout, ledger and matrix records in the same PR, reading CI, and post-deploy live checks.
3. **Batch what does need a yes.** Check the consequences first, then ask once, naming all of them, for example: "Apply migration A to staging, then run the gate. Table locked for about a minute. Rollback file ready." One yes covers exactly what it names.
4. **Still asked, every time:** a merge or production deploy outside Merge When Ready below, a migration on a hosted project, production data, any gate bypass (its five items still apply), sending or publishing on the founder's behalf, spending, accounts, secrets, permissions or security settings, deleting data or branches, force-push, and a product choice the repository cannot settle.
5. **A claim is checked, not assumed.** If the founder or a tool says a step was done and it was not, report what was observed and do not act on the claim.
6. **Measure it.** Each closeout that asked for approvals lists how many and which could have been avoided. The 50 to 70% is a target; no percentage is claimed until sessions are counted.

These rules change when to ask. They relax no gate and no evidence rule. The app's own permission prompts are separate and are not bypassed. Plan-first approval still applies.

### Merge When Ready -- Standing Rule

Adopted 2026-11-25 on the founder's instruction: "Merge all unmerged PRs whenever they are fully ready for merge. Do not wait for HITL explicit requests." A push to `main` deploys landing, investor and lite, so this is standing approval for that deploy too. That deploy runs only through the hosted pipeline (`deploy-production.yml` to Vercel, blocked since 2026-11-30 and started only by hand since 2026-12-22, which this standing approval does not cover; Render + Firebase once migrated), never from a local machine.

**Fully ready** means all of these, checked by the session that merges:

1. Open, not a draft, based on `main`, no conflicts, no requested changes, no unresolved review thread.
2. Every check passed on a head that contains the current `main`. None failed or pending. Skips are only the usual ones for that PR type. `main`'s ruleset ("Main Protection Ruleset", updated 2026-12-10) requires six status checks: `Build, Lint, Type Check`, `CodeQL (javascript-typescript)`, `CodeQL (java-kotlin)`, `Secret Scan`, `dependency-review` and `pnpm Critical Vulnerability Gate`, without requiring the branch to be up to date. Other checks (Playwright, the Pilot Golden Path gate, SonarCloud and the rest) are not required, so GitHub's `CLEAN` is still not proof, and GitHub auto-merge stays unused until every check this rule counts is required. One named exception, adopted 2026-11-26 on the founder's yes: on a docs-only PR, the commit status `Vercel Deployments – AXXESS TRIaxis powered by Triaxis Ventures` left `pending` with "Required and affected projects deploying" counts as the usual skip, because `vercel.json` creates no deployment for `docs/**` and Vercel never resolves that status. It applies only when the branch matches `docs/**`, every changed path (both sides of a rename) ends in `.md` or is a documentation file under `docs/` (`.txt`, images, `.pdf`, `.csv`, `.tsv`, `.json`), no `Vercel – <project>` status exists on the head, and `node scripts/docs-pr-vercel-skip.mjs <pr>` prints `"ok":true`; the merging session records that output. Any other failed or pending Vercel status still blocks, including this one when it is failed (for example "Account is blocked.").
3. Its own acceptance criteria are met and its closeout or PR text leaves nothing that has to be done before merging. A PR-specific hold ("needs the founder's go", "not to be merged until") is lifted by the founder, not by this rule.
4. It depends on no unapplied hosted migration, secret, setting or founder sign-in, and bypasses no gate. A major dependency version also needs its release notes read and the result recorded.
5. No other session is working on its branch.

Merge one PR at a time, with a merge commit, at the exact head that was checked. Do the live check and record it before the next merge (while no hosted deploy step exists, `main` CI green on the merge commit stands in for it, per Cloud-Only item 4). `main` goes red when any `main` workflow run on the merge commit fails, with two exclusions: the blocked Vercel deploy (`deploy-production.yml`, while Cloud-Only item 4 applies) and Dependabot's own "Dependabot Updates" jobs, which are not CI. If a live check fails or `main` goes red, stop merging, open a revert PR, and tell the founder. A PR that is not ready is reported with its reason, and is not pushed to unless that is the session's own task.

### Production Gate Bypass -- Standing Rule

Any deploy or merge that reaches production without its normal gate passing -- `--skip-checks`, `--no-verify`, an admin merge override, or any other mechanism that lets a change through a failed or unavailable check -- requires all five of the following, stated explicitly *before* the bypass happens, not reconstructed afterward:

1. **Explicit reason** -- why the gate is being bypassed right now, not deferred until it can pass normally.
2. **Known failed/unavailable gate, named exactly** -- which specific check failed or was unavailable (e.g., "Vitest worker crash, known pre-existing infra issue," not a vague "checks didn't pass").
3. **Accepted risk, stated** -- what could concretely go wrong in production as a direct result of skipping this specific gate.
4. **Rollback condition, stated** -- the exact observable condition that triggers a rollback, decided before deploying, not improvised after an incident.
5. **Mandatory post-deployment verification** -- a specific, named check performed immediately after the bypassed deploy goes live, confirming the risk in (3) did not materialize.

Absent all five, do not bypass the gate -- stop and fix the underlying failure, or hand back to the founder for an explicit go/no-go decision instead. This rule exists because a real instance of bypassing a gate under pressure, without this structure, was flagged as a growth area in external session analysis (Paxel Report #13, `docs/readiness/PAXEL_REPORT_13_CODEX_BEHAVIORAL_ANALYSIS_2026_08_07.md`) -- it formalizes the stronger pattern this program has shown elsewhere (named passing gates, explicit risk acceptance) as the baseline, not the exception.
