import { afterEach, describe, expect, it, vi } from "vitest";

// Gap 6 (2026-12-16): "connected an integration" is one of the five activation events. The callback now
// sends `integration_connected` with ids and the provider only, and only when the connection was saved.
const admin = vi.hoisted(() => ({ configured: true }));
vi.mock("../../../../../auth/serverSession", () => ({
  getServerAuthSession: async () => ({ user: { id: "user-1", organizationId: "org-1", role: "Organization Admin", email: "admin@example.com" }, accessToken: "token-1" }),
}));
vi.mock("../../../../../repositories/supabaseEnterpriseRepositories", () => ({
  tenantScopeFromUser: (user: { id: string; organizationId: string; role: string }) => ({ userId: user.id, organizationId: user.organizationId, role: user.role }),
  auditLogsRepository: { record: async () => undefined },
}));
vi.mock("../../../../../repositories/supabaseAdmin", () => ({
  isSupabaseAdminConfigured: () => admin.configured,
  supabaseAdminRest: async (table: string) => (table === "integration_connections" ? [{ id: "conn-1" }] : undefined),
}));
vi.mock("../../../../../services/integrations/oauthProvider", () => ({
  verifyOAuthState: () => ({ ok: true, payload: { organizationId: "org-1", userId: "user-1", codeVerifier: "v" } }),
  getOAuthProviderConfiguration: () => ({ configured: true, redirectUri: "https://example.test/cb", missing: [] }),
  exchangeOAuthCode: async () => ({
    scope: ["read"],
    tokenReference: "ref-1",
    oauthSubject: "subject@example.com",
    vaultRecord: { tokenReference: "ref-1", encryptedPayload: "x", algorithm: "a", keyId: "k", accessTokenHash: "h", scope: ["read"], oauthSubject: "subject@example.com" },
  }),
  hashOAuthState: () => "state-hash",
  buildIntegrationConnectionUpsert: () => ({}),
}));
const posthog = vi.hoisted(() => ({ capture: vi.fn(), flush: vi.fn(async () => undefined) }));
vi.mock("../../../../../lib/posthog-server", () => ({ getPostHogClient: () => posthog }));

import { GET } from "./route";

const callback = () =>
  GET(new Request("https://landing.triaxisventures.com/api/connectors/oauth/callback?provider=gmail&code=abc&state=xyz", {
    headers: { host: "landing.triaxisventures.com" },
  }));

describe("Connector OAuth callback analytics", () => {
  afterEach(() => {
    admin.configured = true;
    posthog.capture.mockClear();
  });

  it("sends integration_connected with the provider and ids only once the connection is saved", async () => {
    const response = await callback();
    expect(response.headers.get("location")).toContain("status=connected");
    expect(posthog.capture).toHaveBeenCalledWith({
      distinctId: "user-1",
      event: "integration_connected",
      properties: { organization_id: "org-1", provider_id: "gmail" },
    });
    expect(JSON.stringify(posthog.capture.mock.calls)).not.toMatch(/@|subject|ref-1/);
  });

  it("sends nothing when nothing was saved", async () => {
    admin.configured = false;
    const response = await callback();
    expect(response.headers.get("location")).toContain("status=not_configured");
    expect(posthog.capture).not.toHaveBeenCalled();
  });
});
