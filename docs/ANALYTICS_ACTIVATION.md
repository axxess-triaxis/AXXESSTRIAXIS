# Analytics: activation events and why PostHog was empty

Added 2026-12-16 (gap 6 of `docs/readiness/GAP_CLOSURE_PLAN_2026_12_16.md`). Code: `src/services/analytics/activation.ts`.

## The five activation steps

| Step | Event | Sent from | Properties (ids only) |
|---|---|---|---|
| `signed_up` | `sign_up_completed` | server: `src/app/api/auth/sign-up/route.ts`; client: `src/features/auth/EnterpriseAuthFlowPage.tsx` | server: `auth_method`; distinct id = Supabase user id |
| `created_workspace` | `workspace_created` | server: `src/app/api/onboarding/provision/route.ts` | `organization_id`, `workspace_id` |
| `connected_integration` | `integration_connected` | server: `src/app/api/connectors/oauth/callback/route.ts`, only when the connection was saved | `organization_id`, `provider_id` |
| `completed_first_task` | `task_completed` (first per user) | client: `src/features/tasks/TasksSection.tsx` via `taskStatusEvents()` | `task_id`, `previous_status`, `next_status` (plus the standard envelope) |
| `returned_within_7_days` | none: a PostHog retention query | PostHog | n/a |

No event carries a name, email address, phone number, document text or other personal data. Server events use the
Supabase user id as the distinct id. Client events go through `sanitizeAnalyticsPayload` (`src/services/analytics/sanitize.ts`),
which drops keys such as `email`, `phone`, `content`, `message` and `description`. Until 2026-12-16 two server routes did
send email addresses: sign-up used the email as the distinct id, and login sent it as a person property. Both are fixed,
with tests (`src/app/api/auth/sign-up/route.analytics.test.ts`, `src/app/api/auth/login/route.analytics.test.ts`).
People already created in PostHog with an email distinct id or email property stay there until someone removes them
in PostHog (a founder console step).

Consent: the product asks for the Terms of Service, Privacy Policy, AI Usage Notice and Beta Disclaimer at onboarding
(`requiredOnboardingNotices`, `packages/shared/src`). There is no separate analytics opt-in or cookie banner in the
code. This change keeps that model and adds no new data category. Whether an explicit analytics opt-in is needed
is a founder decision.

Session recording is not changed here. The web SDK (`PostHogSessionReplayInit.tsx`) masks all text and inputs and
disables recording only inside the native app; whether recordings happen on the web is the PostHog project's
"Record user sessions" setting, which is off.

## "Returned within 7 days" (`returned_within_7_days`)

A retention insight in PostHog: **Product analytics → New insight → Retention**.

- Cohortizing event: `sign_up_completed` (first time).
- Returning event: any event (`$pageview` from the SDK, or `user_login`).
- Period: Day, 7 periods. A user is "returned within 7 days" if they return on any day 1 to 7.

The same as SQL (PostHog → SQL editor):

```sql
-- returned_within_7_days: share of sign-ups who came back on day 1-7
with signups as (
  select person_id, min(timestamp) as signed_up_at
  from events
  where event = 'sign_up_completed'
  group by person_id
)
select
  count() as signed_up,
  countIf(returned) as returned_within_7_days,
  round(100 * countIf(returned) / count(), 1) as pct
from (
  select s.person_id,
         max(e.timestamp > s.signed_up_at + interval 1 day
             and e.timestamp <= s.signed_up_at + interval 8 day) as returned
  from signups s
  left join events e on e.person_id = s.person_id
  group by s.person_id
)
```

Note: the server sign-up event uses the Supabase user id and the browser SDK starts anonymous, so a person merges
only once the app calls `identify` with that id after sign-in (`AnalyticsContext.tsx`). Check the merge in PostHog
before trusting the number.

## Why PostHog has received nothing

Measured in code on 2026-12-16; the console side is for the founder to check.

1. **Named events are off unless `NEXT_PUBLIC_ANALYTICS_PROVIDER` is set.** `normalizeAnalyticsProvider` in
   `src/services/analytics/providers.ts` maps a missing value to `noop`, and `isAnalyticsEnabled()` then returns
   false, so every client `trackEvent` goes to the mock provider. `render.yaml` did not set it; it now sets `auto` on
   all three staging services. Whether the Vercel projects set it is not visible from the repository.
2. **The SDK needs the key at build time.** `instrumentation-client.ts` calls `posthog.init` only when
   `NEXT_PUBLIC_POSTHOG_KEY` is in the build. If the project received *no* events at all, not even `$pageview` or
   autocapture, then no deployed build had the key, or nothing has been deployed since it was added. Vercel has
   refused deploys since 2026-11-30, so no build since then can have it.
3. **Server events need the key on the server.** `src/lib/posthog-server.ts` returns no client without
   `NEXT_PUBLIC_POSTHOG_KEY`.
4. Requests go through `/ingest` (rewrites in `next.config.mjs`) and the CSP allows `*.posthog.com`; nothing found
   there blocks events.

Console checks (founder): the PostHog project's API key matches `NEXT_PUBLIC_POSTHOG_KEY` on each deploy target;
`NEXT_PUBLIC_ANALYTICS_PROVIDER=auto` is set on each Vercel project; a build has shipped since the key was set.

## PostHog only

PostHog is the one product analytics tool: the founder adopted the recommendation on 2026-12-17 as a `CLAUDE.md`
standing rule ("Product Analytics: PostHog Only"; ledger ANALYTICS-POSTHOG-ONLY), and Mixpanel was removed the same day:
the `mixpanel-browser` package, its provider, the provider that fanned events out to both tools, the Mixpanel query
health check and admin tile, its env entries in `.env.example` and `render.yaml`, its CSP hosts, and its mention on the
privacy page. `NEXT_PUBLIC_ANALYTICS_PROVIDER` now accepts `auto` or `posthog`; any other value, `mixpanel` included,
turns named events off. `src/services/analytics/posthogOnly.test.ts` pins this.

Why PostHog:
- It was already wired more deeply: SDK init in `instrumentation-client.ts`, server events through `posthog-node`,
  the `/ingest` proxy, the CSP, the event taxonomy in `src/services/observability/posthogTaxonomy.ts`, query health
  checks (`src/services/integrations/postHogQueryHealth.ts`), and retention or SQL queries for the activation funnel.
- Mixpanel was client-only here, plus a query-health check and an admin tile.
- One tool halves the places personal data could leak and the consent surface.

Founder steps outside the repository: delete `NEXT_PUBLIC_MIXPANEL_TOKEN` and the `MIXPANEL_*` secrets from Render (and
any other host). The founder decided on 2026-12-22 to keep the Mixpanel project (founder-stated in the session): it is
not closed, its existing data stays, and no code sends to it.
