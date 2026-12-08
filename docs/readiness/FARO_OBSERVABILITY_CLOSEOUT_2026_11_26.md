# Grafana Faro Frontend Observability -- Closeout (2026-11-26)

## What changed

- `@grafana/faro-web-sdk@2.14.0` (dependency) and `@grafana/faro-cli@0.13.4` (devDependency), added with
  pnpm. 2.15.0 was published 2026-11-23, inside the repo's 7-day `minimumReleaseAge` gate, so 2.14.0
  (2026-11-09) was used.
- `src/lib/observability/faro.ts` (new): `getFaroConfig` / `startFaro`. Off unless `NEXT_PUBLIC_FARO_URL`
  is set; never throws; sets the bundle ID global Faro reads to the commit SHA.
- `instrumentation-client.ts`: calls `startFaro()` before Sentry and PostHog init.
- `next.config.mjs`: `https://faro-collector-prod-ap-south-1.grafana.net` added to CSP `connect-src`;
  `compiler.runAfterProductionCompile` hook calls `scripts/faro-sourcemaps.mjs`.
- `scripts/faro-sourcemaps.mjs` (new): uploads `.next/static` maps with faro-cli (endpoint, appId 2533,
  stackId 1939884, bundle ID = `VERCEL_GIT_COMMIT_SHA`). Skips unless `FARO_SOURCEMAP_API_KEY` is set;
  never fails the build; the key is read from the environment, never put on a command line.
- `.env.example`: `NEXT_PUBLIC_FARO_URL`, `FARO_SOURCEMAP_API_KEY`.
- Tests: `src/lib/observability/faro.test.ts` (7), `scripts/faro-sourcemaps.test.ts` (6).

## Design decisions found during the work (deviations from the plan, recorded)

1. **No webpack plugin.** The founder pasted Grafana's `@grafana/faro-webpack-plugin` snippet. This app
   builds with Next.js 16 + Turbopack, where a webpack plugin never runs. The founder chose SDK + CLI.
2. **Upload inside `next build`, not after it.** `@sentry/nextjs` 10.76.2 turns on browser source maps for
   Turbopack builds and deletes them after its own upload, inside `next build`
   (`handleRunAfterProductionCompile.js`, `deleteArtifacts()`). A post-build script would find no maps.
   `withSentryConfig` wraps an existing `compiler.runAfterProductionCompile` and calls it *first*
   (`getFinalConfigObjectBundlerUtils.js`, Proxy `apply`), so the Faro upload runs there and Sentry still
   deletes the maps afterwards. No Sentry option changed and no new deletion code was needed.
3. **No `faro-cli inject-bundle-id`.** It prepends a snippet to line 1 of every built JS file with no
   newline (`faro-cli` `cli.cjs`, `snippet + content`), which would shift line-1 columns and break both the
   Sentry and Faro maps. Instead `startFaro()` sets `globalThis["__faroBundleId_AXXESS TRIaxis"]`, the same
   global `faro-core` `getBundleId()` reads.
4. Sentry uses Turbopack native debug IDs on Next 16 (`constructTurbopackConfig.js`), so it does not rewrite
   the built JS after the Faro upload; it only strips the trailing `sourceMappingURL` comment.

## What did not change

- No Sentry, PostHog or Mixpanel behavior. No Faro tracing package (would add `traceparent` headers to
  Supabase fetches). Landing and investor repos, mobile apps: untouched.
- Side effect, checked: adding Faro moved the shared `@opentelemetry/core` peer that Sentry resolves from
  2.11.0 to 2.12.1. Sentry's peer range is `^1.30.1 || ^2.1.0` (`npm view @sentry/opentelemetry@10.76.2
  peerDependencies`), so it is inside the declared range.

## Closeout Evidence

Issue ID: none (founder request in session, 2026-11-26)
Title: Add Grafana Faro frontend observability
Origin plan: session plan file (plan mode, approved 2026-11-26)
Implementation commit(s): see PR
PR: see PR
Branch: feat/grafana-faro

Verification result (raw summary lines):
- Typecheck (`pnpm run typecheck`): exit 0
- Mobile typecheck (`pnpm --dir apps/mobile run typecheck`): exit 0
- Lint (`pnpm run lint`, `--max-warnings=0`): exit 0
- Build (`pnpm run build`): exit 0; `✓ Compiled successfully in 9.4min`;
  `[faro] Skipping source map upload: FARO_SOURCEMAP_API_KEY is not set.`; `.map` files under
  `.next/static` after build: 0
- supabase:verify: exit 0, `"status": "passed"`
- New tests: `vitest run src/lib/observability/faro.test.ts scripts/faro-sourcemaps.test.ts`:
  `Test Files 2 passed (2)`, `Tests 13 passed (13)`
- Full suite, first run (`pnpm run test`): `Test Files 2 failed | 350 passed | 1 skipped (353)`,
  `Tests 2 failed | 2289 passed | 1 skipped (2292)`, plus 64 vitest-pool worker start-up timeouts
- Full suite, retry (`pnpm run test -- --maxWorkers=2`): no result. Vitest exited with code 5 partway, no
  summary line (local machine memory exhaustion; see Errors). The PR's CI run is the independent full-suite
  check.
- Local preview (`next dev`, no Faro env), http://localhost:3001/: page hydrated, title "AXXESS by Triaxis",
  `typeof window.faro` = `undefined`, 0 resource requests to `grafana.net`. Served CSP `connect-src`
  includes `faro-collector-prod-ap-south-1.grafana.net` (`curl -sI`).
- Not done: a browser check with a dummy `NEXT_PUBLIC_FARO_URL` (would mean editing the founder's
  `.env.local`); init with a URL is covered by `faro.test.ts` instead.

Acceptance criteria (stated before the work began):
1. Unset `NEXT_PUBLIC_FARO_URL` = no Faro init, no throw: covered by `faro.test.ts` ("is off", "does
   nothing without a collector URL", "never throws").
2. Set = Faro sends and CSP allows the collector: CSP entry added; live send not verified (needs the
   founder's collector URL).
3. Maps upload only with `FARO_SOURCEMAP_API_KEY`; build never fails; no new public maps: build log skip
   line, 0 maps after build, `faro-sourcemaps.test.ts` ("never fails the build").
4. Full gates: see above.

Regression test: not a bug fix. One real bug was caught by the new test before commit: the CLI was resolved
by file path (`@grafana/faro-cli/dist/cjs/cli.cjs`), which the package `exports` map does not allow; fixed
to `@grafana/faro-cli/cli`.

Errors hit this session:
- `npx` blocked by PowerShell execution policy (synthetics wizard). Resolution: ran `npx.cmd`; execution
  policy not changed.
- `faro-sourcemaps.test.ts` "runs the CLI when configured" failed: CLI subpath not exported. Resolution:
  fixed import, re-run 13/13 passed.
- `faro.test.ts` "never throws" failed with the mock's own error. Resolution: reproduced in a throwaway
  test that Vitest 5 fails a test when a `vi.fn` implementation throws even if caught; a plain function
  passes. Test rewritten without `vi.fn` for the throw; re-run 13/13 passed. `startFaro` was unchanged.
- Full suite: 2 failures (`SettingsSection.tabs.test.tsx` 15s timeout, `TasksSection.agentic.test.tsx`
  heading not found) and 64 worker start-up timeouts. Neither file imports Faro. Isolated re-run:
  `Test Files 2 passed (2)`, `Tests 11 passed (11)`. Worker timeouts are the memory-exhaustion issue
  documented in `vitest.config.mjs` (2026-08-25). Full retry with `--maxWorkers=2`: Vitest exited code 5
  with no summary. Recorded, owner next session: root cause found in the log -- Vitest 5 prints
  "`test.poolOptions` was removed in Vitest 4", so the `maxThreads: 4` cap in `vitest.config.mjs` has been
  ignored since that upgrade and workers run uncapped. Fix is a one-line config move to top-level
  `maxWorkers`, out of scope for this PR.
- Pre-existing, observed in the local preview: 8 console CSP errors blocking `www.vexo.co/analytics.js`,
  `getlaunchlist.com/js/widget.js` and `va.vercel-scripts.com` debug scripts under `script-src`. This PR
  does not touch `script-src` (see diff). Recorded for the next session.
- Synthetics wizard (`npx.cmd @grafana/cloud-setup synthetics`): still waiting at npm's install prompt in
  the founder's terminal; no synthetic checks exist. Owner: founder.

- PR #621 review (CodeRabbit, 2026-12-04), confirmed against faro-cli 0.13.4 `cli.cjs` before acting:
  (a) `findMapFiles(dir, recursive = false)` only searched `.next/static` itself, while Turbopack writes
  maps under `static/chunks/...`, so the upload would have found no maps; (b) without
  `keepSourcemaps` the CLI deletes each map after upload (`uploadFilesInChunks`), before Sentry's own
  upload, which would have silently broken Sentry symbolication once the Faro key is set; (c) `execFile`
  had no timeout, so a hung `curl` would hang `next build`. Resolution: `--recursive`,
  `--keep-sourcemaps`, and `FARO_UPLOAD_EXEC_OPTIONS` (5 min timeout, 16 MiB buffer). Regression tests
  failed first (`Tests 3 failed | 6 passed (9)`), then `Tests 16 passed (16)` across both Faro files.
- PR #621 review, second round (CodeRabbit, 2026-12-07): (d) with `--gzip-contents` faro-cli writes
  `<output-path>/<timestamp>.tar.gz` and removes it only on success, so a timeout or failure would
  leave an archive of every map in `.next/static`; (e) CLI stdout/stderr and the error message were
  logged verbatim and could carry the API key. Resolution: snapshot `.tar.gz` names in `.next/static`
  before the run and remove new ones in `finally`; `redactSecret` masks `FARO_SOURCEMAP_API_KEY` in
  forwarded output and the failure message. Regression tests failed first (`Tests 4 failed | 9 passed
  (13)`), then `Tests 20 passed (20)` across both Faro files; eslint and `pnpm run typecheck` exit 0.
  Same session: merged `origin/main` (9681250); only `pnpm-lock.yaml` conflicted, resolved by taking
  main's lockfile and re-running `pnpm install` (diff vs main = the Faro packages only).
- PR #621 CI, "pnpm Critical Vulnerability Gate": `pnpm audit --prod --audit-level critical` reports
  `cross-spawn` `>=7.0.0 <7.1.0` (command injection on Windows), path `apps__mobile>expo>@expo/cli>...`
  only; not from Faro. Repo-wide since 2026-12-03; patched 7.1.0 is installable under
  `minimumReleaseAge` after 2026-12-05 18:48 UTC. Owner: the cross-spawn override PR, not this one.
- PR #621 CI, 4 Vercel checks: "Account is blocked." Founder-side account state, not this change.

Decision outcomes:
- Decision: SDK + faro-cli upload in the Sentry-wrapped after-compile hook, runtime bundle ID.
  Outcome: Pending, review by 2026-12-10 (needs the founder's env vars and one real error in Grafana with
  a de-minified stack).

Final status: Partial -- code shipped behind env flags; Faro is off in every environment until the
founder sets `NEXT_PUBLIC_FARO_URL` (and `FARO_SOURCEMAP_API_KEY` for maps) in Vercel.

Remaining risk:
- The collector host is assumed to be `faro-collector-prod-ap-south-1.grafana.net` from the source map
  endpoint's region. If the founder's collector URL is on another host, the CSP entry must change.
  Founder-stated, source artifact needed: the collector URL itself.
- faro-cli shells out to `curl`; present on Vercel's build image is assumed, not verified. If missing, the
  upload logs a warning and the build continues.
- Not verified live: Faro events arriving in Grafana, maps de-minifying a real stack trace.

Follow-up: founder sets the two Vercel env vars; then a live check (one forced client error, seen in
Grafana with source lines).
