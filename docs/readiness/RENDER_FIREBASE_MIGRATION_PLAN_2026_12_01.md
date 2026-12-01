# Render + Firebase Migration Plan (2026-12-01)

Status: **Plan only.** Nothing in this document has been built, deployed, created or bought. No Render or Firebase account, project, service, secret or DNS record was created in writing it.

## Why this exists (evidence chain)

| Step | Evidence |
| --- | --- |
| External signal | Since 2026-11-30 all three sites (landing, investor, lite at `*.triaxisventures.com`) return Vercel `402 DEPLOYMENT_DISABLED` ("Payment required"). Recorded in the session memory of 2026-11-30; not re-checked live in this pass. |
| Knock-on | `.github/workflows/outreach-tick.yml` POSTs to `https://landing.triaxisventures.com/api/outreach/tick` every 15 minutes. It was disabled on 2026-12-01 because the target returns 402. |
| Product decision | Founder, 2026-12-01: "Any next deployment goes to Render+Firebase. Vercel+Supabase is exhausted." *Founder-stated, source artifact needed* (the ruling is in a session transcript, not in a repo file). |
| Shipped artifact | None yet. This plan is the first step. |
| Verification | Inventory below was produced from repo state at `origin/main` `f1a86222` with `grep`/`ls`; counts are exact for that commit. Pricing facts were read from render.com and firebase.google.com on 2026-12-01 and must be re-checked at sign-up. |

## Acceptance criteria for the migration (what "done" will mean)

1. `https://landing.triaxisventures.com/` returns 200 from Render, and `POST /api/outreach/tick` with the tick secret returns 2xx; Outreach Tick re-enabled and its next scheduled run green.
2. investor and lite return 200 from Render with the same host behaviour as before (`src/proxy.ts` redirects and the Lite allowlist).
3. Sign-in, a tenant-scoped read and a tenant-scoped write work on landing against the new data layer, and the two-tenant isolation check passes: the full harness (`pnpm run supabase:verify:two-tenant-isolation` or its replacement) on staging, and the read-only probe of item 5.9 on production.
4. Each step has a closeout with a live check (URL, status, timestamp, deployed SHA).

---

## 1. How the app is deployed today

- **One Next.js app, three Vercel projects.** The root app (`package.json` `build: next build`, `next.config.mjs`) is built three times from the same repo. The projects differ only in environment variables (for example `NEXT_PUBLIC_AXXESS_DEMO_MODE=true` on investor) and in hostname, which `src/proxy.ts` uses to decide routing.
  - landing: `triaxis-www-frontend-import` (`prj_TKNs...`)
  - investor: `triaxis-product-investor-demo` (`prj_DmQE...`)
  - lite: `triaxis-product-lite-web` (`prj_NQOB...`). `apps/lite-web/package.json` is only a wrapper that runs the root build.
  - A fourth project, `axxesstriaxis`, serves `beta.triaxisventures.com` through Vercel's Git integration (`docs/VERCEL_DEPLOYMENT.md`). It is also behind the 402. **This plan does not move beta**: whether it becomes a fourth Render service, redirects to landing, or is retired is decision D10. Until then its Wix record stays as it is.
  - Source: header of `.github/workflows/deploy-production.yml`.
- **Data and auth:** Supabase, reached with **plain `fetch` to PostgREST, GoTrue and Storage**. There is no `@supabase/supabase-js` dependency. Staging is in Tokyo, prod in Sydney.
- **DNS:** `triaxisventures.com` uses **Wix nameservers** (`ns0/ns1.wixdns.net`). Subdomains are `A` records to Vercel's `76.76.21.21`. Source: `docs/readiness/HOSTING_DEPLOYMENT_ARCHITECTURE_2026_07_24.md`, "DNS Delegation Status".

## 2. Every Vercel-specific dependency

| # | Dependency | Where | Render equivalent / action |
| --- | --- | --- | --- |
| V1 | Project config: framework, build/install commands, region `syd1` | `vercel.json` | Render Web Service: build `pnpm install --frozen-lockfile && pnpm run build`, start `pnpm start` (the existing `start: next start` script; Render sets `PORT`, which `next start` reads). Region: Render has **Singapore**, no Sydney. Pick Singapore. Keep `vercel.json` until Vercel is gone, then delete it. |
| V2 | Three Vercel crons: `/api/cron/pilot-command-center-snapshot` (02:00 UTC), `/api/cron/social-connector-sync` (08:00), `/api/cron/brand24-alert-sync` (08:00) | `vercel.json` `crons`; handlers in `src/app/api/cron/*/route.ts` check `Authorization: Bearer $CRON_SECRET` | Render cron jobs are **not free**. Use GitHub Actions schedules, the same pattern as `outreach-tick.yml`: one workflow that curls each path with `CRON_SECRET`. No handler change needed. |
| V3 | Deploy pipeline: `vercel pull/build/deploy --prebuilt` for three projects | `.github/workflows/deploy-production.yml`; secrets `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID_*` | Render auto-deploy from `main` per service, or a Render deploy hook called from a new workflow after CI. Retire the Vercel jobs one site at a time: remove `deploy-landing` in the step 3 PR (landing now on Render), and the investor and lite jobs only at step 5, after those sites have moved, so they keep deploying while still on Vercel. |
| V4 | Manual CLI deploy script | `scripts/deploy-vercel.mjs`, `docs/VERCEL_DEPLOYMENT.md` | Retire, or replace with a Render deploy-hook script. |
| V5 | Investor EOD sync calls the Vercel API | `scripts/investor-eod-sync.mjs`, `.github/workflows/eod-investor-sync.yml` (`VERCEL_TOKEN`, `VERCEL_ORG_ID`) | Re-point at the Render API (list deploys of the investor service) or retire. |
| V6 | `@vercel/analytics` and `@vercel/speed-insights` | `package.json`; `<Analytics/>`, `<SpeedInsights/>` in `src/app/layout.tsx` | Off Vercel they post to `/_vercel/*` and get 404. Remove both, or render them only when `process.env.VERCEL` is set. PostHog/Mixpanel already cover analytics. |
| V7 | `NEXT_PUBLIC_VERCEL_ENV`, `NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA` | `src/lib/observability/faro.ts`, `src/services/analytics/config.ts`, `scripts/faro-sourcemaps.mjs` | Render exposes `RENDER_GIT_COMMIT` and `IS_PULL_REQUEST`. Add a small `deployEnv()` helper that reads either, and map `NEXT_PUBLIC_*` at build time. Without this Faro and analytics report environment `production`/`development` from `NODE_ENV` and no release SHA. |
| V8 | `env.VERCEL` guard in LangSmith tracing | `src/services/ai/tracing/langsmithTracer.ts:39` | Still safe on Render: the `NODE_ENV === "production"` check one line above keeps tracing off. Add `env.RENDER` to the guard for clarity. |
| V9 | Function limits `export const maxDuration` (30/60 s) | `src/app/api/ai/agentic-chat/route.ts`, `src/app/api/documents/extract/route.ts`, `src/app/api/documents/upload/complete/route.ts` | Ignored by `next start`; a Render web service has no per-request limit (proxy timeout is long). No change, but long requests now hold the single 512 MB instance. |
| V10 | File tracing for native modules (`outputFileTracingIncludes`, `serverExternalPackages` for `@napi-rs/canvas`, `pdfjs-dist`, `tesseract.js`) | `next.config.mjs` | Written for Vercel's traced function bundles. On Render the full `node_modules` is on disk, so these are harmless. Verify `/api/documents/extract` OCR once on Render (glibc Linux x64, same as Vercel). |
| V11 | Middleware on the Edge runtime | `src/proxy.ts` (comments say "Edge Runtime proxy") | `next start` runs it in Node. Host logic is unchanged, but its default host lists use the custom domains. `AXXESS_LITE_HOSTS` **replaces** the hardcoded default list (`lite.triaxisventures.com`, `triaxis-product-lite-web.vercel.app`; see `docs/ENVIRONMENT_VARIABLES.md` and `src/config/liteSurfaceHosts.ts`), it does not add to it. If the lite Render service sets it, the value must list `lite.triaxisventures.com` **and** the `*.onrender.com` host. Check after the change: on both hosts `/dashboard` redirects to `/lite` and a blocked API path returns 404 (XLA-21 / XL-4 guard). |
| V12 | Image optimisation | `next/image` in 2 files under `src`; no `images` block in `next.config.mjs` | Self-hosted Next uses `sharp` in-process. Works; costs CPU/RAM on the free instance. |
| V13 | Rewrites `/ingest/*` to PostHog, security headers | `next.config.mjs` `rewrites()`/`headers()` | Work the same under `next start`. CSP `connect-src` lists `https://*.supabase.co`; add Firebase hosts (`*.googleapis.com`, `securetoken.googleapis.com`, `identitytoolkit.googleapis.com`, `firebasestorage.googleapis.com`) when auth moves. |
| V14 | Environment variables | 83 distinct `process.env.*` names in `src`; three Vercel projects each hold their own set | Render **Environment Groups**: one shared group plus one per site. `NEXT_PUBLIC_*` are inlined at build, so each service must build with its own values (three builds per merge, as today). The values have to be copied from Vercel; with the account blocked, the founder must export them (`vercel env pull` per project) or re-enter them. |
| V15 | Domains and TLS | Vercel project domains; Wix `A 76.76.21.21` records | See section 5. |
| V16 | Callers that hard-code the landing URL | `outreach-tick.yml` (`TICK_URL`), `workers/lead-sourcing` (`AXXESS_BASE_URL` parameter in `template.yaml`), `NEXT_PUBLIC_APP_URL`, Resend webhook (`/api/outreach/resend-webhook`), Meta/WhatsApp webhooks | Unchanged if the custom domain moves to Render. Only change them if we run on `*.onrender.com` before DNS moves. |

## 3. Every Supabase usage and its Firebase equivalent

Counts are from `supabase/migrations/*.sql` (62 files) at `f1a86222`.

| # | Supabase feature | Size in this repo | Firebase equivalent | Gap |
| --- | --- | --- | --- | --- |
| S1 | Postgres tables | **129** tables, multi-tenant (`tenant_id`, `organization_id`) | Firestore (NoSQL documents) **or** Firebase SQL Connect (formerly Data Connect: Postgres on Cloud SQL, GraphQL API) | Firestore means redesigning every table and every join; the repositories (`src/repositories/*`, `supabaseEnterpriseRepositories.ts` alone is 1,840 lines) are written against PostgREST query strings. SQL Connect keeps Postgres but replaces PostgREST with generated GraphQL operations, and Cloud SQL is billed. |
| S2 | Row Level Security | **261** `create policy` statements; `auth.uid()` used 163 times | Firestore Security Rules (client access) / server-side checks | No 1:1. Tenant isolation is today enforced by the database for every user-JWT request. In Firestore it moves to Security Rules plus code; SQL Connect has `@auth` directives but no RLS. This is the largest security risk of the move. |
| S3 | SQL functions and triggers | **29** functions (`has_tenant_role`, `can_access_document`, `record_audit_event`, `match_rag_document_chunks`, ...), **64** triggers (audit log, `set_updated_at`, super-admin guards, `sync_user_access`) | Cloud Functions triggers (Blaze only) or app code | Audit-log and guard triggers must be re-implemented in app code or Functions; Cloud Functions need Blaze. |
| S4 | RPCs called by the app | `rpc/search_rag_chunks_fulltext` (16 call sites), `rpc/match_rag_document_chunks` (10), `rpc/search_documents_fulltext` (2), `rpc/search_knowledge_articles_fulltext` (1), `rpc/record_audit_event` (1) | Firestore has no full-text search; vector search exists (`findNearest`) | Full-text search needs an external index (Algolia/Typesense, extra account) or a Postgres that stays. |
| S5 | Extensions | `pgvector` (384-dim gte-small embeddings, `20261005120000_rag_chunk_embeddings_gte_small.sql`), `pgcrypto` | Firestore vector search; SQL Connect supports `pgvector` | Fine on SQL Connect; re-embedding needed for Firestore. |
| S6 | Edge Function | `supabase/functions/embed` (gte-small via `Supabase.ai.Session`, free, no key) | Cloud Functions (Blaze) + a model, or Vertex AI embeddings (billed) | No free built-in model on Firebase. Options: run gte-small inside the Render Node process (`@huggingface/transformers`, about 70 MB more RAM) or call Vertex. |
| S7 | Auth (GoTrue) | Calls to `/auth/v1/token?grant_type=password`, `/token` (refresh), `/otp`, `/verify`, `/user` (11 sites), `/authorize?provider=google`, `/factors` (MFA), `/logout`. Code: `src/auth/*`, `src/app/api/auth/*`. Session cookie `axxess-access-token` (`src/proxy.ts`). Mobile: `EXPO_PUBLIC_SUPABASE_URL/ANON_KEY` in `apps/mobile`. | Firebase Authentication (email/password, email link, Google, phone, TOTP MFA on Identity Platform) | Users must be exported and re-imported (Firebase supports bcrypt hash import; Supabase hashes are bcrypt). **Firebase UIDs are strings; the schema uses `uuid` user ids** in `auth.users` references. Microsoft sign-in (`NEXT_PUBLIC_AUTH_MICROSOFT_ENABLED`) and TOTP MFA need Identity Platform. Spark caps at 3,000 daily active users. |
| S8 | Storage | Buckets `axxess-documents`, `axxess-avatars` (with storage RLS policies); code: `src/services/storage/chunkedUploadStorage.ts`, `profileMediaStorage.ts`, `src/app/api/documents/storage-url/route.ts` | Cloud Storage for Firebase | **Requires Blaze** (since 2026-02-03 even the default bucket). Signed URLs and per-tenant path rules must be rewritten as Storage Security Rules. |
| S9 | Server credentials | `SUPABASE_SECRET_KEY` / `SUPABASE_SERVICE_ROLE_KEY` (`src/repositories/supabaseAdmin.ts`), `NEXT_PUBLIC_SUPABASE_URL/ANON_KEY`, `SUPABASE_DB_URL`, `SUPABASE_JWT_SECRET` | Firebase Admin SDK service-account JSON | New secret; store in Render env (or AWS Secrets Manager per the repo's secret rules). |
| S10 | Migrations and tests | `supabase/migrations`, `supabase/tests` (RLS tests), `scripts/verify-supabase-migrations.mjs`, `.github/workflows/supabase-cli.yml`, `supabase-rls.yml`, `security-isolation-tests.yml` | Firestore has no migrations; SQL Connect uses its own schema files | All Supabase CI gates must be replaced, not just deleted, or tenant isolation loses its test. |
| S11 | Realtime | Not used by the app (only test files mention it) | n/a | none |

### Recommended data path (needs the founder's call, decision D1)

A full Firestore rewrite touches 129 tables, 261 policies and every repository. That is weeks of work and the highest-risk change this program could make to tenant isolation. Three paths, cheapest risk first:

- **Path A (recommended): Firebase Auth + Storage, keep Postgres.** Move auth to Firebase Authentication and files to Cloud Storage for Firebase. Keep the schema as is on a managed Postgres that is **not** Supabase, served by self-hosted **PostgREST** on Render so the repository layer barely changes. PostgREST verifies Firebase ID tokens via Google's JWKS and accepts only this project's tokens: `jwt-aud` set to the Firebase project ID (Firebase puts the project ID in `aud`; the interim Supabase setting `authenticated` is replaced at step 7), and the issuer `https://securetoken.google.com/<project-id>` checked where the PostgREST version supports it, otherwise by the `auth.uid()` shim rejecting any other `iss`. A staging test confirms a token from a different Firebase project is refused; a small `auth.uid()` shim reads the `sub` claim and maps it to the existing `uuid` user id through a lookup table. The app needs the same mapping: today `src/auth/*` puts the auth user's id into the user context, and `src/auth/provisioning.ts` writes it to `public.users.id` (a `uuid`). Step 7's auth adapter therefore resolves the Firebase UID to the existing `uuid` through that lookup (for a new user, step 7's server-side sign-up handler generates the `uuid` and, in one transaction, inserts the matching row into the compatibility `auth.users` table and the lookup table, before `src/auth/provisioning.ts` inserts `public.profiles`, whose `id` references `auth.users(id)`) and passes only the `uuid` on, never the Firebase UID. Staging check: onboarding and a user-attributed write succeed for both an imported and a new user. Firebase ID tokens carry no `role` claim, so PostgREST would fall back to the anonymous role and the grants and policies written for `authenticated` (for example `supabase/migrations/20261106130000_api_role_checks.sql`) would not apply. Each user therefore gets the custom claim `role: "authenticated"` set with the Admin SDK at import and at sign-up (custom claims appear only in ID tokens issued after they are set, so the sign-up flow waits for the server to set the claim and then calls `getIdToken(true)` to force a fresh token before its first data request), PostgREST reads it with `jwt-role-claim-key = ".role"`, and a staging check confirms a signed-in request runs as `authenticated`, including the very first request after a brand-new sign-up. RLS, triggers, RPCs and `pgvector` keep working. Postgres host options: Render Postgres (free instance **expires after 30 days**, then paid from about USD 6/month) or Cloud SQL via Firebase SQL Connect (billed after its trial).
- **Path B: Firebase SQL Connect for data.** Postgres stays, but PostgREST calls become SQL Connect GraphQL operations: rewrite of the repository layer, RLS replaced by `@auth` directives. Needs Blaze.
- **Path C: Firestore for data.** Full redesign; full-text search needs a third service; all RLS tests rewritten. Only if the founder wants zero Postgres.

## 4. Order of moves (landing and `/api/outreach/tick` first)

Each step is its own PR with its own live check. Steps 1 to 3 do not depend on the data decision.

| Step | Move | Depends on | Live check |
| --- | --- | --- | --- |
| 0 | Founder answers D1 to D10 (section 7). Lower the TTL on the Wix records for `landing`, `investor`, `lite` to the minimum at least a day before step 3 (the first DNS move). | founder | TTL visible in `nslookup -debug` |
| 1 | Code PR, no deploy: `deployEnv()` helper (V7), gate `@vercel/analytics`/`speed-insights` (V6), `render.yaml` blueprint with three web services and env groups, GitHub Actions cron workflow for the three crons (V2, created **disabled**). Split the single Supabase base URL into three settings (data API, auth, storage), each defaulting to `NEXT_PUBLIC_SUPABASE_URL`, so step 6 can move data without moving auth or storage. Standard gates: typecheck, lint, test, build. | none | CI green |
| 2 | **Landing on Render, still on the current Supabase** (only if Supabase prod is still reachable, decision D2). One Render web service in Singapore (D8), landing env group, **`OUTREACH_SENDING_ENABLED=false`** whatever Vercel had. Test on `*.onrender.com`. | step 1, D2, D3, D5, D8 | `GET /` 200 on onrender host; `POST /api/outreach/tick` with secret returns 200 `{"skipped":"sending_disabled"}`, so the test cannot send email |
| 3 | Point `landing.triaxisventures.com` at Render (section 5). Before enabling the cron workflow, make sure the three Vercel crons (V2) cannot fire, so the sync endpoints are not called twice: while the Vercel account stays blocked its deployments, and so its crons, do not run; if Vercel is restored first, turn off cron jobs in each Vercel project's settings, or deploy a `vercel.json` without `crons`, and confirm none is listed before going on. Then enable the cron workflow. **Only after the founder says yes to D7, and only if D2 = yes:** set `OUTREACH_SENDING_ENABLED=true` and re-enable Outreach Tick. Without D7 the tick stays disabled and sending stays off; with D2 = no the tick waits for step 6 (section 4.2). | step 2, D6; D7 for sending | `curl -sI https://landing.triaxisventures.com/` returns 307 to `/dashboard` with a Render header (`src/proxy.ts` redirects landing's root), and `curl -sIL` ends 200 on the sign-in page; lead-sourcing worker's next run reaches `AXXESS_BASE_URL`; after D7, next Outreach Tick run green |
| 4 | Investor and lite as two more Render services, then their DNS. Investor is demo mode and needs no live data. | step 3, D4 (free hours) | 200 on both; lite blocks `/dashboard` (XLA-21) |
| 5 | Retire Vercel workflow V3, scripts V4/V5, `vercel.json`. | step 4 | `deploy-production.yml` no longer runs Vercel; a merge deploys all three on Render |
| 6 | Data move per D1 (Path A procedure in section 4.1). Staging first, production only after staging passes. | D1, D2 (or a named backup, section 4.2), D9 full two-tenant isolation harness passes on staging (empty `cleanupErrors`); read-only isolation probe passes on production (item 5.9); RLS test suite passes against the new DB; per-table row counts match the dump |
| 7 | Auth move: Firebase project, export Supabase users, keep the server signing key in PostgREST's JWKS and reissue `DATA_API_SERVICE_JWT` with the new audience (section 4.1 item 2), import with bcrypt hashes, uid mapping table, swap `src/auth/*` and the mobile client, CSP update (V13). Staging first, then prod with a forced re-login. | step 6, D3 | sign-in, MFA, Google sign-in on landing; mobile login on a build |
| 8 | Storage move: copy `axxess-documents` and `axxess-avatars` objects, rewrite the two storage services and the signed-URL route, Storage Rules per tenant. | step 7, Blaze (D3) | upload, download and cross-tenant denial checked |
| 9 | Embeddings (S6) and Supabase CI gates (S10) replaced; Supabase projects left paused, not deleted, for 30 days. | step 6 | RAG release gate green |

### 4.1 Step 6 procedure (Path A)

1. **Bootstrap the target Postgres before the migrations.** The migrations assume Supabase objects: 163 `auth.uid()` calls, `auth.role()`, foreign keys to `auth.users`, policies on `storage.objects` and `storage.buckets`, and the roles `anon`, `authenticated`, `service_role`. Write one bootstrap SQL file that creates those roles, an `auth` schema with `users` and shim functions `auth.uid()`, `auth.role()`, `auth.jwt()` that read PostgREST's `request.jwt.claims`, and minimal `storage.buckets`/`storage.objects` tables (kept until step 8 moves files). Apply it, then `supabase/migrations` in order, **on staging first**. If a migration still fails, either extend the bootstrap or change the migration; record which in the step 6 closeout. Production only after the staging RLS suite passes.
2. **Self-hosted PostgREST on Render**, pointed at the target database, **with its own service credential.** `supabaseAdminRest` sends the opaque `sb_secret_...` key as its bearer (`src/repositories/supabaseAdmin.ts`). Supabase's gateway turns that key into a JWT; self-hosted PostgREST accepts only JWTs, so it would reject every server write. Generate a signing key for server use, add its public key to the JWKS PostgREST trusts (next to Supabase's, item 3), mint a `service_role` JWT with an expiry and `aud` equal to PostgREST's current `jwt-aud` (`authenticated` until step 7, since PostgREST checks the audience on every JWT, the service one included), and store it as a new secret, `DATA_API_SERVICE_JWT`. The step 1 code PR makes `supabaseAdminRest` send that JWT whenever the data API setting points away from Supabase. Staging check: a service-role read and write through the new PostgREST succeed with it, and the `sb_secret_` key is rejected. **Carry-over at step 7:** when PostgREST switches to Firebase tokens and `jwt-aud` becomes the Firebase project ID, keep the server public key in the new JWKS, reissue `DATA_API_SERVICE_JWT` with the Firebase project ID as `aud`, deploy it in the same change, and repeat this read/write check on staging before production.
3. **One token issuer at a time.** Until step 7, PostgREST trusts only **Supabase-issued** tokens (the project's JWKS or `SUPABASE_JWT_SECRET`, with audience `authenticated`), so signed-in users keep working; this needs Supabase Auth reachable (D2). Step 7 switches PostgREST to Firebase tokens and forces everyone to sign in again. If Supabase Auth is not reachable, steps 6 and 7 ship together in one production cutover.
4. **Only the data URL moves, and in production only inside item 5.** Using the split from step 1, the data API setting is pointed at PostgREST on staging first. In production it is switched only after the final restore and the row-count check in item 5; until then production keeps reading and writing Supabase. Auth stays on Supabase GoTrue until step 7 and storage on Supabase Storage until step 8, so sign-in, MFA, Google sign-in, documents and avatars keep working.
5. **Final copy, in this order.** Rehearse the whole sequence on staging and time it. Expected window: under an hour at current data size (unmeasured).
   1. **Announce the window.** Uploads and new sign-ups are unavailable during it; sign-ups stay off until step 7.
   2. **Stop writers outside the browser.** Disable Outreach Tick, the cron workflow and the lead-sourcing schedule, and set `OUTREACH_SENDING_ENABLED=false`. Then wait until none of those workflows has a run queued or in progress (`gh run list --status in_progress` and `--status queued` empty for each).
   3. **Maintenance on.** Add a flag in the step 6 code PR that returns 503 on every `/api/*` route, **whatever the method**, except the auth routes named here. The method is not a safe filter: the three cron handlers are `GET` and write (for example `pilot-command-center-snapshot` through `persistAllTenantCommandCenterSnapshots`), and so does the public `GET /api/outreach/unsubscribe` (`addSuppression` into `contact_suppressions`). A test in that PR asserts the flag covers every route under `src/app/api` outside the allowlist. The routes left open are sign-in, session refresh, logout and MFA (`/api/auth/login`, `/api/auth/session`, `/api/auth/logout`, `/api/auth/mfa`). The sign-in route is `POST /api/auth/login` (`src/auth/serverSession.ts`), so the smoke check signs in through the app. `/api/auth/sign-up` stays blocked. `/api/auth/oauth/*` (including `src/app/api/auth/oauth/callback/route.ts`) and `/api/auth/phone/*` stay open, because existing Google and phone users sign in through them. New identities on those paths are refused by the Supabase Auth sign-up setting in 5.4, not by the maintenance flag. Staging check: an existing Google user can sign in during the window. **Document uploads are down**: `POST /api/documents/storage-url`, `/api/documents/upload` and `/api/documents/upload/complete` are blocked, and an upload in progress must be retried after the window.
   4. **No new identities.** Turn off new sign-ups in Supabase Auth ("Allow new users to sign up" off). This refuses direct GoTrue, Google OAuth and phone sign-ups that never pass through the app. Leave it off until step 7, when users are imported into Firebase from Supabase's `auth.users`. No user can then exist in Supabase Auth without a row in the new database. Staging check: a sign-up by each path (app, direct GoTrue, OAuth, phone) is refused. Turning sign-ups off does not stop invitations or admin-created users. No code in `src` calls the GoTrue admin or invite endpoints (checked with `grep`), so the rule is procedural: no one invites or creates a user from the dashboard or the admin API from item 5.4 until step 7. Check at step 7: the set of `auth.users` ids in Supabase equals the set copied at 5.6. Any extra id is copied to the target before the import.
   5. **Freeze Supabase's data API.** A read-only default is not enough, because PostgREST opens its own read-write transactions for POST/PATCH/DELETE.
      - (a) Save the current grants, and only the grants: `pg_dump --schema-only --schema=public -Fc -f pre_freeze.dump`, then `pg_restore -l pre_freeze.dump | grep ' ACL ' > acl.list`. Replaying a whole schema dump would fail on objects that already exist.
      - (b) Run `revoke insert, update, delete, truncate on all tables in schema public from anon, authenticated, service_role;` and revoke `execute` from the same roles on the functions that write (`record_audit_event` and any other `security definer` function that writes, from the 29 in section 3). Every PostgREST request, user or service key, runs as one of these roles. GoTrue (`supabase_auth_admin`) and Storage (`supabase_storage_admin`) stay writable, so sign-in and token refresh keep working.
      - Check: a direct `POST` to `/rest/v1/<table>` is rejected with both a user token and the service key, `rpc/record_audit_event` is rejected, and a sign-in succeeds.
      - This is a production database change and part of the D9 yes.
   6. **Copy data only, into the migrated target.** The target already has the bootstrap and migrations from item 1, so do not replay any schema.
      - First clear rows the migrations seeded on the target: `truncate` every `public` table in one statement with `cascade`. For example, `20260731100000_ai_provider_budget.sql` inserts the `openai` and `openrouter` rows, which would clash with the source's copies on the primary key. The source holds its own copy of every such row, and the rehearsal on staging includes this step.
      - `public`: `pg_dump --data-only --schema=public -Fc`. Restore with `session_replication_role = replica` so audit and `updated_at` triggers do not fire a second time.
      - `auth.users`: copy only the columns the bootstrap table has, with `\copy (select ...) to csv` and `\copy ... from`. The `public` foreign keys need these rows.
      - `storage.buckets` and `storage.objects`: copy the metadata rows the same way. They are kept until step 8 moves the files.
      - Check: per-table row counts match the source for every copied table.
   7. **Freeze the target too.** Save its grants (`pg_dump --schema-only --schema=public -Fc -f target_pre_open.dump` and its own `target_acl.list`) and apply the same revokes to `anon`, `authenticated` and `service_role`. Check: a direct `POST` through the new PostgREST is rejected.
   8. **Switch the data URL** to the new PostgREST, with maintenance still on and both databases frozen.
   9. **Identity check, then smoke checks.** First compare the set of `auth.users` ids in Supabase with the set copied at 5.6. The target is still frozen, so this runs before any user can write. Any extra id (for example from an invitation despite the ban in 5.4) is copied to the target before going on. The staging rehearsal sends one invitation during the window to prove this check catches it. Then the **smoke checks:** sign-in, a tenant read, a read-only isolation probe (a user of one tenant asks `/rest/v1` for known row ids of another tenant and gets none back), and a rejected direct write on the target. Nothing can write to either database during them. The read-only probe is the production isolation gate. The full harness, `scripts/verify-two-tenant-isolation.mjs`, writes its own fixtures (organizations, profiles, members, roles, auth users), its header forbids running it against a production project with real tenant data, and its cleanup is best effort. So it runs **on staging only**: on the staging rehearsal of this procedure, against the same schema, grants and RLS policies, and it must pass, with an empty `cleanupErrors` list, before the production window is booked. It is never run against production.
   10. **Open, only if every check passes:**
       - restore write access for `service_role` only, with explicit statements rather than the saved ACL list (an ACL entry can hold grants for several roles): `grant insert, update, delete on all tables in schema public to service_role;` plus `grant execute` to `service_role` on the writing functions revoked at 5.5(b). No browser holds that key, and the maintenance flag (which blocks every API route outside the auth allowlist whatever the method, item 5.3) and the stopped schedules with no run in flight (item 5.2) keep the server itself from writing until the boundary. Staging check: an authorized `GET /api/cron/pilot-command-center-snapshot` and a valid `GET /api/outreach/unsubscribe` link both return 503 while maintenance is on. Check that a direct `POST` with a user token is still rejected, then confirm one test insert with `DATA_API_SERVICE_JWT` works and delete it;
       - only after that test passes, restore the `anon` and `authenticated` grants from `target_acl.list` and lift maintenance straight away. The point of no return is the moment this restore **starts**, even if it fails partway: from then on the target is the live database;
       - re-enable the cron workflow and lead-sourcing schedule;
       - only if D7 still stands: set `OUTREACH_SENDING_ENABLED=true` and re-enable Outreach Tick; otherwise both stay off.

       Supabase's data API stays frozen and sign-ups stay off until step 7. If any check fails, go to item 6 without opening.
6. **Data rollback.**
   - **The rollback boundary is the start of the `anon` and `authenticated` grant restore in item 5.10, including a restore that fails partway.** Browsers write only with those roles, so until then the only write to the target is the operator's own test insert, which is deleted, and nothing needs reconciling. This includes a failure of the test insert itself or of the `service_role` grant restore: revoke the target's `service_role` grants again and roll back with the steps below.
   - **Before the boundary:**
     1. Re-apply only Supabase's saved grants (`pg_restore -L acl.list -d <Supabase prod connection> pre_freeze.dump`; rehearsed on staging so it is known to apply cleanly).
     2. Confirm a test insert into Supabase succeeds, connecting straight to Supabase rather than through the app, then delete it.
     3. Only then point the data URL back at Supabase.
     4. Turn Supabase sign-ups back on, lift maintenance and re-enable the schedules (the tick and `OUTREACH_SENDING_ENABLED=true` only if D7 stands).
   - **After the boundary, the new database is the rollback target**, whatever fails, including a failure later inside item 5.10.
     - An app rollback on Render must keep the new data URL. Render restores a deploy's environment variables along with the deploy, so re-check the data URL after any rollback.
     - Returning to Supabase after that needs its own freeze and a reverse data copy, decided by the founder.
   - Supabase prod keeps **running** after step 6, because sign-in (until step 7) and files (until step 8) still live there. It is paused only after step 8, as step 9 says, and then kept intact, not deleted, for at least 30 days.

### 4.2 If Supabase prod is not reachable (D2 = no)

Step 2 then runs as **step 2-N**: the same Render service, minus the D2 dependency, with `OUTREACH_SENDING_ENABLED=false` and the Supabase settings left at their current values. Public pages render; sign-in and every data-backed page fail until steps 6 and 7. Step 3 (DNS) still applies, but Outreach Tick stays disabled whatever D7 says, because with sending enabled it reads and writes Postgres through `outboundRepository` and fails until the data moves (with sending disabled it returns 200 `skipped` before any database call). Step 2-N's own live check: `curl -sI` on the onrender host returns 200 for `/` (the root redirect to `/dashboard` applies only to the custom hosts listed in `src/proxy.ts`, so it is checked at step 3), a public page such as `/pricing-plans` returns 200, and `POST /api/outreach/tick` with the secret returns 200 `{"skipped":"sending_disabled"}` (the sending check runs before any database call; if it returns 5xx instead, record it, since the tick stays disabled either way). Step 6 needs a copy of production data, and **this repo holds none** (`supabase/seeds` are fixtures). Possible sources, all on the founder's side of the Supabase dashboard: un-pausing or restoring the prod project long enough to dump it, or a backup download for the paused project, if Supabase offers one on the Free plan (not verified). If the founder names a source, step 6 uses it in place of the live dump and moves ahead of step 4. A backup has a recovery point: record its timestamp in the step 6 closeout, list which tables could have changed after it (outreach, leads, replies, audit logs), and get the founder's explicit yes to losing anything written after that point **before** the production restore. Without that yes, production cutover does not happen.

**Backup restore procedure.** This path has its own order. Items 5.4 and 5.5 and the item 6 rollback act on live Supabase, so they do not apply here, and steps 6, 7 and 8 ship as one cutover.

1. **Prerequisites.**
   - The founder's yes to the recovery-point loss (above).
   - A source for the file bytes as well as the database. The backup holds only `storage.objects` metadata; the documents and avatars themselves live in Supabase Storage (`src/services/storage/chunkedUploadStorage.ts`, `profileMediaStorage.ts`). The source is either a short resume of the project to export the buckets, or an object export from Supabase. Without one, the founder must explicitly decide to abandon those files, and the restore then drops the matching `storage.objects` rows and document references, listed in the closeout.
2. **Fence the old source.** A failed request can be a temporary outage, so it is not a fence. The only accepted fence is a project the Supabase dashboard shows as **Paused**, kept paused by the founder until step 9. It is not resumed for any reason other than item 1's file export, and then only while the target is still closed. Rotating API keys is not a fence, because legacy `anon`/`service_role` keys and direct database connections keep working alongside the new keys. Record the paused state, and that `/rest/v1` and `/auth/v1/health` fail. If the project cannot be confirmed paused, cutover is blocked. If Supabase answers normally, it is reachable after all: stop and use the normal item 5 sequence instead.
3. **Maintenance and writers off:** items 5.1 to 5.3. Deploy the step 7 Firebase auth code with maintenance on and Firebase sign-ups disabled.
4. **Restore into the migrated target.**
   - Follow item 5.6 with the backup as the source.
   - Compare per-table row counts with counts taken from the backup itself.
   - Import users into Firebase from the backup's `auth.users`.
   - Copy the file bytes into Cloud Storage for Firebase, unless they were abandoned under item 1.
5. **Freeze the target and switch:** items 5.7 and 5.8.
6. **Checks:**
   - a Firebase sign-in by an imported user;
   - onboarding and a user-attributed write by an imported and a new user (the target is still frozen, so run these on staging in the rehearsal);
   - a tenant read and the read-only isolation probe (the full harness runs on staging only, as in item 5.9);
   - a rejected cross-tenant write;
   - a document download, if the files were kept.
7. **Open:** item 5.10. Firebase sign-ups go on after the checks.
8. **If a check fails there is no old system to return to.** Keep maintenance on. If the `anon`/`authenticated` grants were already restored, re-freeze the target with the 5.7 revokes. Fix forward, or reset the target and restore again. Reset means `truncate` of every `public` table plus the copied `auth.users` and `storage` rows, in one statement with `cascade`. The bootstrap and migrations from item 1 stay, so item 5.6's data-only restore applies cleanly. Then repeat items 4 to 6. Production stays closed until step 2 (fence) and step 6 (checks) both pass.

**If no source exists, step 6 is blocked, the tick stays down, and starting with an empty database is a separate founder decision**, not something this plan assumes.

## 5. DNS cutover and rollback

Current: Wix DNS, `A landing.triaxisventures.com 76.76.21.21` (same for `investor`, `lite`, `www`, `beta`; `www` and apex belong to the Wix website and are **not** moved by this plan).

Cutover per hostname (founder does this in Wix, decision D6):

1. Add the custom domain to the Render service; Render shows the target `<service>.onrender.com`.
2. In Wix: delete the `A` record for the subdomain and add `CNAME landing -> <service>.onrender.com`. (Wix allows CNAME on subdomains.)
3. Wait for Render to verify and issue the certificate (automatic, Let's Encrypt). Verify: `nslookup landing.triaxisventures.com` shows the CNAME; `curl -sIL https://landing.triaxisventures.com/` follows the 307 to `/dashboard` and the redirect to sign-in, ending 200 with a valid certificate.
4. Only if the founder has said yes to D7 (and, when D2 = no, only after step 6): set `OUTREACH_SENDING_ENABLED=true`, re-enable Outreach Tick, then watch its next run. Otherwise leave both off.

Rollback:

- **While Vercel is still blocked, rolling DNS back to `76.76.21.21` brings back the 402, not the site.** So the real rollback is on Render: redeploy the previous Render deploy (one click, or `render deploys` on the last good commit) and revert the PR.
- Once Vercel is unblocked (if ever), DNS rollback is: delete the CNAME, re-add `A <sub> 76.76.21.21`. With a low TTL this takes minutes.
- Trigger for rollback, decided before cutover: `curl -sIL https://landing.triaxisventures.com/` not ending 200 on the sign-in page (after the 307 to `/dashboard`) for 10 minutes after DNS resolves, or Outreach Tick returns non-2xx twice in a row, or any cross-tenant read in the read-only isolation probe.
- Outreach Tick is disabled again before any rollback so no email goes out from a half-moved stack.

## 6. Cost on the free tiers

Read 2026-12-01 from render.com and firebase.google.com; re-check at sign-up.

**Render (Hobby/free)**
- Free web service: 512 MB RAM, spins down after 15 minutes idle, about one minute to wake.
- **750 free instance hours per workspace per month, shared by all free services.** When used up, every free service is suspended until the next month.
- Consequence: Outreach Tick hits landing every 15 minutes, so landing never sleeps and uses about 720 to 744 hours a month on its own. **Three free services cannot all fit.** Investor and lite would push the workspace over the cap mid-month and take landing down with them.
- Cron jobs, background workers and persistent disks are paid. Paid web services start at USD 7/month each.
- Free Postgres: 1 GB, **expires 30 days after creation** (14-day grace, then deleted). Not usable as the production database.
- 512 MB may be tight for OCR (`tesseract.js`, `@napi-rs/canvas`) and in-process image optimisation. Unmeasured; check memory on the first deploy.

**Firebase (Spark, no cost)**
- Authentication: free, but Spark is capped at **3,000 daily active users**; Blaze gives 50,000 monthly active users free. TOTP MFA and Microsoft sign-in need Identity Platform.
- Firestore: 1 GiB stored, 50,000 reads and 20,000 writes per day; the read and write quotas reset daily, so going over blocks requests until the next daily reset; the 1 GiB storage cap is a separate limit that blocks writes while storage stays over it.
- **Cloud Storage for Firebase requires Blaze** (since 2026-02-03), with a no-cost allowance inside Blaze.
- **Cloud Functions require Blaze.**
- SQL Connect: 8,300 operations per day on Spark; Cloud SQL itself is billed after its trial.

**Realistic monthly cost (estimate, not a quote)**
- Minimum to bring landing and the tick back: **USD 0** (one free Render service; existing Supabase if reachable).
- All three sites up all month: one free service plus two paid at USD 7 = **about USD 14/month**, or keep investor/lite free and accept that they sleep and may be suspended late in the month if landing uses the hours.
- Path A data: Render Postgres paid (about USD 6 to 7/month for the smallest; check) plus one more web service for PostgREST (free hours are gone, so USD 7) = **about USD 13 to 14/month more**.
- Firebase on Blaze for Storage: likely USD 0 at current volume, but Blaze needs a card on file and has no hard spend cap; set a budget alert.
- Against the founder-stated lean model (USD 1,300 lifetime burn, *Founder-stated, source artifact needed*), the full move is roughly USD 30/month, versus USD 0 for landing alone.

## 7. Founder decisions needed

| # | Decision | Why it is the founder's | Recommended |
| --- | --- | --- | --- |
| D1 | Data path: A (Firebase Auth + Storage, keep Postgres), B (SQL Connect), or C (Firestore) | Product and security boundary; weeks of difference in effort | A |
| D2 | Is Supabase prod (database and Auth) still reachable and allowed as an **interim** backend while landing moves? If not, which copy of production data does step 6 restore from (section 4.2)? | Founder ruled Supabase "exhausted"; only the founder knows if that means unusable or just no new work, and only the founder can reach the Supabase dashboard | Yes, interim only, until steps 6 and 7 |
| D3 | Create a Render account/workspace and a Firebase project; put Firebase on Blaze (card on file) for Storage | Accounts, spending, card | Render now; Firebase when step 7 starts |
| D4 | Pay USD 7/month per extra Render service, or keep investor/lite on free and accept sleep/suspension | Spending | Paid for landing only if free hours run short; investor/lite free at first |
| D5 | Copy secrets into Render: export from the blocked Vercel projects (or re-enter), plus `OUTREACH_TICK_SECRET`, `CRON_SECRET`, Resend and Supabase keys | Secrets | Founder exports; agent maps names only, never values |
| D6 | DNS changes in Wix for `landing`, `investor`, `lite` (TTL lower, then CNAME) | DNS is outward-facing and in the founder's Wix account | Do landing first |
| D7 | Re-enable Outreach Tick and set `OUTREACH_SENDING_ENABLED=true` on Render (it starts `false` in step 2) | Sends real email on the founder's behalf | Yes, after step 3's live check |
| D8 | Region: Render Singapore (no Sydney) vs Oregon/Frankfurt; Firebase region (asia-south1 Mumbai for India GTM, or australia-southeast1 near the Sydney data) | Data residency for India/UAE customers | Singapore for Render; asia-south1 for Firebase |
| D9 | Hosted migrations and the `pg_dump` from Supabase prod (production data) | Production data, per the Approval Load rule | Asked once, batched with D2 |
| D10 | `beta.triaxisventures.com` (Vercel project `axxesstriaxis`): move as a fourth Render service, redirect to landing, or retire | Public domain and product surface | Redirect to landing; no fourth service on the free hours |

## 8. Scope of this document

- **Changed:** this file only.
- **Not changed:** no code, workflow, `vercel.json`, env var, DNS record, account or deploy.
- **Verified:** file paths, counts (129 tables, 261 policies, 29 functions, 64 triggers, 83 env names, RPC call sites) by `grep` on `f1a86222`. Pricing read from vendor pages on 2026-12-01.
- **Not verified:** that the sites still return 402 today; that Supabase prod is reachable; Render's paid Postgres price and build-minute allowance; memory use of this app on 512 MB; Firebase Identity Platform pricing for TOTP MFA.
- **Unsupported claim:** none made. Monthly cost figures are estimates from list prices.

Sources: [Render free tier](https://render.com/articles/platforms-with-a-real-free-tier-for-developers-in-2026), [Render free instances](https://render.com/blog/free-tier), [Render Docker hosting pricing](https://render.com/hosting/docker), [Firebase pricing plans](https://firebase.google.com/docs/projects/billing/firebase-pricing-plans), [Firebase Auth limits](https://firebase.google.com/docs/auth/limits), [Cloud Storage for Firebase billing change](https://firebase.google.com/docs/storage/faqs-storage-changes-announced-sept-2024), [Firebase SQL Connect pricing](https://firebase.google.com/docs/sql-connect/pricing).
