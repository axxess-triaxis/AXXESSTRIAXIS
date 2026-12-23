# AXXESS on Render: environment variable names (staging)

Render + Firebase migration plan 2026-12-01, item V14. **Names only. No value is in this repo.**
The founder copies values from the blocked Vercel projects (`vercel env pull` per project) or
re-enters them (decision D5). Claude maps names, never values.

How the names were found: every `process.env.X` / `env.X` read in `src/` outside tests
(119 names at the commit of this PR), plus the names Render sets itself. `render.yaml` is
the source of truth for what each staging service gets; this table was generated from it.

- **public, inlined at build**: `NEXT_PUBLIC_*`. Baked into the client bundle at build time, so each
  service needs its own value before it builds, and a change needs a rebuild.
- **secret**: entered in the Render dashboard (`sync: false` in `render.yaml`). Never committed.
- **setting**: a plain value; fine in `render.yaml` when it is the same for every environment.

GitHub repo secrets for `.github/workflows/deploy-render.yml`, one deploy hook URL per service (Render:
service > Settings > Deploy Hook): `RENDER_DEPLOY_HOOK_LANDING_STAGING`,
`RENDER_DEPLOY_HOOK_INVESTOR_STAGING`, `RENDER_DEPLOY_HOOK_LITE_STAGING`. Anyone holding a hook URL can
start a deploy, so treat it as a secret.

Kept off in staging on purpose: `OUTREACH_SENDING_ENABLED` is `false` in the shared group, so a
staging tick never sends email. Production values, including that flag, come with the production
services in a later PR.

| Name | Kind | Where it goes on Render (staging) |
| --- | --- | --- |
| `ANTHROPIC_API_KEY` | secret | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `ASANA_ACCESS_TOKEN` | secret | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `ASANA_WORKSPACE_GID` | setting | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `AXXESS_AI_DEFAULT_PROVIDER` | setting | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `AXXESS_AI_PAID_PROVIDERS` | setting | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `AXXESS_AI_ROUTER_ENABLED` | setting | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `AXXESS_AI_ROUTING_MODE` | setting | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `AXXESS_AUDIT_EXPORT_TTL_MINUTES` | setting | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `AXXESS_COMMAND_CENTER_FANOUT` | setting | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `AXXESS_COMMAND_CENTER_FANOUT_LIMIT` | setting | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `AXXESS_COMMAND_CENTER_ORGANIZATION_ID` | setting | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `AXXESS_COMMAND_CENTER_USER_ID` | setting | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `AXXESS_FEEDBACK_EMAIL_FROM` | setting | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `AXXESS_FEEDBACK_NOTIFICATION_EMAIL_TO` | setting | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `AXXESS_INVITATION_EMAIL_FROM` | setting | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `AXXESS_INVITATION_EMAIL_REPLY_TO` | setting | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `AXXESS_LITE_HOSTS` | setting | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `AXXESS_OAUTH_STATE_SECRET` | secret | landing (set by you); lite (set by you) |
| `AXXESS_PILOT_COMMAND_CENTER_MODE` | setting | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `AXXESS_PLATFORM_OPERATOR_ORGANIZATION_ID` | setting | landing (set by you) |
| `AXXESS_SANDBOX_RUNNER_MODE` | setting | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `AXXESS_SOCIAL_ALERTS_ENABLED` | setting | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `AXXESS_SOCIAL_SYNC_FANOUT_LIMIT` | setting | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `AXXESS_SURFACE` | setting | lite = `lite` |
| `AXXESS_TOKEN_VAULT_KEY` | secret | landing (set by you); lite (set by you) |
| `AXXESS_TOKEN_VAULT_KEY_ID` | setting | landing (set by you); lite (set by you) |
| `BRAND24_API_KEY` | secret | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `BRAND24_PROJECT_ID` | setting | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `CALLISMATIC_API_KEY` | secret | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `CALLISMATIC_URL` | setting | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `CRON_SECRET` | secret | landing (set by you) |
| `EMBED_FUNCTION_SECRET` | secret | landing (set by you); lite (set by you) |
| `FALCON_API_BASE_URL` | setting | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `FALCON_API_KEY` | secret | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `GMAIL_IMPORT_MAX_BODY_CHARS` | setting | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `GOOGLE_AI_API_KEY` | secret | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `GROQ_API_KEY` | secret | landing (set by you); lite (set by you) |
| `GROQ_FALLBACK_MODEL_ID` | setting | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `GROQ_MAX_TOKENS` | secret | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `GROQ_MODEL_ID` | setting | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `IS_PULL_REQUEST` | setting | Set by Render |
| `JAIS_API_BASE_URL` | setting | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `JAIS_API_KEY` | secret | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `LANGCHAIN_RUNS_ENDPOINTS` | setting | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `LANGSMITH_AGENT_ENVIRONMENT` | setting | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `LANGSMITH_AGENT_ID` | setting | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `LANGSMITH_API_KEY` | secret | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `LANGSMITH_ENDPOINT` | setting | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `LANGSMITH_RUNS_ENDPOINTS` | setting | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `LANGSMITH_TRACING` | setting | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `LANGSMITH_WORKSPACE_ID` | setting | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `LEAD_SOURCING_MONTHLY_VERIFY_CAP` | setting | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `LEAD_SOURCING_WORKER_SECRET` | secret | landing (set by you) |
| `LINKEDIN_ACCESS_TOKEN` | secret | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `LINKEDIN_CLIENT_ID` | setting | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `LINKEDIN_CLIENT_SECRET` | secret | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `LOCAL_AI_PROVIDER_ENABLED` | setting | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `META_APP_ID` | setting | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `META_APP_SECRET` | secret | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `META_PAGE_ACCESS_TOKEN` | secret | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `META_WEBHOOK_VERIFY_TOKEN` | secret | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `MICROSOFT_GRAPH_IMPORT_MAX_BODY_CHARS` | setting | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `MIXPANEL_PROJECT_ID` | setting | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `MIXPANEL_SERVICE_ACCOUNT_SECRET` | secret | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `MIXPANEL_SERVICE_ACCOUNT_USERNAME` | setting | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `NEXTAUTH_SECRET` | secret | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `NEXT_PUBLIC_ANALYTICS_DISABLED` | public, inlined at build | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `NEXT_PUBLIC_ANALYTICS_PROVIDER` | public, inlined at build | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `NEXT_PUBLIC_APP_URL` | public, inlined at build | landing (set by you); investor (set by you); lite (set by you) |
| `NEXT_PUBLIC_AUTH_PHONE_ENABLED` | public, inlined at build | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `NEXT_PUBLIC_AXXESS_APP_VERSION` | public, inlined at build | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `NEXT_PUBLIC_AXXESS_AUTH_SHELL` | public, inlined at build | group `axxess-staging` = `true` |
| `NEXT_PUBLIC_AXXESS_DEMO_MODE` | public, inlined at build | landing = `false`; investor = `true`; lite = `false` |
| `NEXT_PUBLIC_DEPLOY_COMMIT_SHA` | public, inlined at build | Set by the build command from `RENDER_GIT_COMMIT` |
| `NEXT_PUBLIC_DEPLOY_ENV` | public, inlined at build | group `axxess-staging` = `staging` |
| `NEXT_PUBLIC_META_APP_ID` | public, inlined at build | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `NEXT_PUBLIC_MIXPANEL_TOKEN` | public, inlined at build | landing (set by you); investor (set by you); lite (set by you) |
| `NEXT_PUBLIC_POSTHOG_HOST` | public, inlined at build | landing (set by you); investor (set by you); lite (set by you) |
| `NEXT_PUBLIC_POSTHOG_KEY` | public, inlined at build | landing (set by you); investor (set by you); lite (set by you) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | public, inlined at build | landing (set by you); lite (set by you) |
| `NEXT_PUBLIC_SUPABASE_URL` | public, inlined at build | landing (set by you); lite (set by you) |
| `NEXT_TELEMETRY_DISABLED` | setting | group `axxess-staging` = `1` |
| `NODE_ENV` | setting | Set by Next/Render, never by hand |
| `NODE_VERSION` | setting | group `axxess-staging` = `22` |
| `OMNIDAMUS_START_API_KEY` | secret | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `OMNIDAMUS_START_URL` | setting | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `OPENAI_API_KEY` | secret | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `OPENNLP_ENABLED` | setting | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `OPENNLP_ENDPOINT` | setting | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `OPENNLP_KEY` | secret | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `OPENROUTER_API_KEY` | secret | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `OUTREACH_DAILY_SEND_BUDGET` | setting | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `OUTREACH_FORWARD_TO` | setting | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `OUTREACH_FROM` | setting | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `OUTREACH_ORGANIZATION_ID` | setting | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `OUTREACH_REPLY_TO` | setting | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `OUTREACH_RESEND_API_KEY` | secret | landing (set by you) |
| `OUTREACH_RESEND_WEBHOOK_SECRET` | secret | landing (set by you) |
| `OUTREACH_SENDER_ADDRESS` | setting | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `OUTREACH_SENDER_COMPANY` | setting | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `OUTREACH_SENDER_NAME` | setting | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `OUTREACH_SENDING_ENABLED` | setting | group `axxess-staging` = `false` |
| `OUTREACH_TICK_SECRET` | secret | landing (set by you) |
| `OUTREACH_UNSUBSCRIBE_SECRET` | secret | landing (set by you) |
| `POSTHOG_PERSONAL_API_KEY` | secret | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `POSTHOG_PROJECT_ID` | setting | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `PRODUCT_HUNT_DEVELOPER_TOKEN` | secret | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `PRODUCT_HUNT_POST_SLUG` | setting | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `RENDER` | setting | Set by Render |
| `RENDER_GIT_COMMIT` | setting | Set by Render |
| `RESEND_API_KEY` | secret | landing (set by you) |
| `RESEND_WEBHOOK_SECRET` | secret | landing (set by you) |
| `SENTRY_AUTH_TOKEN` | secret | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `SENTRY_ORG` | setting | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `SENTRY_PROJECT` | setting | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `STACK_RESULTS_SECRET` | secret | landing (set by you) |
| `SUPABASE_JWT_SECRET` | secret | landing (set by you); lite (set by you) |
| `SUPABASE_SECRET_KEY` | secret | landing (set by you); lite (set by you) |
| `SUPABASE_SERVICE_ROLE_KEY` | secret | landing (set by you); lite (set by you) |
| `THREADS_ACCESS_TOKEN` | secret | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `VERCEL` | setting | Set by Vercel; never set on Render (read only to detect Vercel) |
| `XAI_API_KEY` | secret | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `X_API_KEY` | secret | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `X_API_SECRET` | secret | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
| `X_BEARER_TOKEN` | secret | Not in the Blueprint yet: add it to the service that uses the feature, when it is used |
