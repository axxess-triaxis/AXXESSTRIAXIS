# Security Policy

AXXESS is designed for enterprise and public-sector deployment. Please treat security issues with care and avoid public disclosure until a fix is available.

## Supported Versions

During pre-1.0 development, only the latest mainline version is actively maintained.

| Version | Supported |
| ------- | --------- |
| main    | Yes       |
| < main  | No        |

## Reporting a Vulnerability

Do not open public issues for vulnerabilities. Send a private report to the project maintainers with:

- Affected area or route.
- Reproduction steps.
- Expected impact.
- Any known tenant, RBAC, data exposure, or escalation path.
- Suggested mitigation, if known.

Maintainers should acknowledge valid reports, assess severity, prepare a fix privately, and publish release notes once the issue is resolved.

## Secret Handling

- Never commit `.env`, `.env.local`, service role keys, API keys, private certificates, or tenant exports.
- Only `NEXT_PUBLIC_*` variables may be exposed to browser code.
- Server-side credentials must be provided through local environment files or managed deployment secrets.
- Use least-privilege keys for development and production integrations.
- GitHub native secret scanning and push protection are enabled on this repository (2026-08-22), independent of the CI-based Gitleaks scan below.

## Security Architecture Status

This section is updated as the actual implementation changes, not written once at project start and left stale — treat any claim here you can't verify against the cited source file as a bug in this document, not a fact about the product.

- **Authentication:** real Supabase Auth (`src/auth/`), not mocked. Session handling and provisioning are live.
- **Authorization:** Postgres Row Level Security role checks plus the application role checks in `src/security/rbac.ts` (Super Admin, Organization Admin, Executive, Manager, Employee, Consultant, Guest). A more granular 8-tier model with a permission matrix exists in `src/security/enterpriseIam.ts` and is unit-tested, but no live route checks permissions against it yet. The one cross-tenant exception (`canViewCrossTenantPilotPortfolio` in `src/security/rbac.ts`) is scoped to a single env-configured operator organization and fails closed if that env var is unset.
- **Tenant isolation:** defense-in-depth. Postgres Row Level Security enforces tenant boundaries at the database layer; an independent application-layer guard (`src/security/tenantGuard.ts`, `assertTenantBoundary`/`canAccessTenantResource`) enforces the same boundary again in application code, wired into the RAG query pipeline (`tenantRagWorkflow.ts`).
- **Audit logging:** application events and database triggers write to `audit_logs`. No row-level policy lets a signed-in user edit or delete an entry. The log is **not** tamper-evident: a SHA-256 hash-chain module exists (`src/security/auditIntegrity.ts`) and is unit-tested, but it is not connected to audit writes, so a change made with direct database access would not be detected by it.
- **Privacy / data subject requests:** `POST /api/privacy/export-request` and `POST /api/account/deletion-request` record a request with a computed plan (`src/privacy/privacyEngine.ts`) naming the data stores involved. Staff have to carry out the plan by hand; automated execution is not built. PII masking and tokenization helpers from the same module are used in AI tracing.
- **Compliance mapping:** `src/compliance/complianceEngine.ts` maps GDPR, EU AI Act, UAE/Saudi PDPL, Singapore, and India DPDP topics to the evidence each would need. It is a unit-tested catalogue that no live route uses yet, and some of the evidence it names does not exist. It is not a certification — see the honest gaps below.
- **Security headers:** Content-Security-Policy, `Referrer-Policy`, `X-Content-Type-Options`, `X-Frame-Options: DENY`, and `Permissions-Policy` are set explicitly (`next.config.mjs`); `Strict-Transport-Security` is applied at the Vercel edge.
- **CI security gates** (`.github/workflows/security.yml`, `security-isolation-tests.yml`):
  - CodeQL (`security-extended`, `security-and-quality`) — blocking.
  - Gitleaks secret scanning — blocking.
  - `pnpm audit --prod --audit-level critical` — blocking, production dependencies, critical severity.
  - `dependency-review` — currently informational only (`continue-on-error: true`); the workflow's own comment attributes this to GitHub's Dependency Graph setting, which needs re-verifying against current repo settings rather than assumed correct.
  - Security Isolation Tests (tenant-boundary, `tenantGuard`, approval audit-log coverage) — currently informational only, an intentional advisory rollout window pending a reliability re-check before being made required.

## Known, honest gaps

Listed here deliberately, not omitted — a security document that only lists strengths reads as marketing, not evidence:

- **No rate limiting** on any API route today, including authentication and AI/RAG query endpoints.
- **`twoFactorAuthEnabled: true`** (`packages/shared/src/index.ts`) is a capability flag, not proof of an active control. TOTP enrolment and challenge routes exist (`src/app/api/auth/mfa/`), but no code was found that requires a second factor at sign-in — do not represent this as an enforced 2FA control.
- **The incident-response procedure is brief and has not been exercised.** `docs/INCIDENT_RESPONSE.md` lists severity levels and steps, without contacts, timelines or notification templates.
- **No third-party penetration test** has been performed.
- **SOC 2, ISO 27001, and HIPAA certification are explicitly not yet pursued** — a deliberate founder decision (`docs/readiness/COMPLIANCE_CERTIFICATION_AND_INVESTOR_FEEDBACK_ROADMAP_2026_08_03.md`), to be revisited when a real procurement process requires it, not preemptively.
