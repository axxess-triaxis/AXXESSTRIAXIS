import { describe, expect, it, vi } from "vitest";

// Gap 6 (2026-12-16): "created a workspace" is one of the five activation events. `workspace_created` was
// declared in the taxonomy but never sent. Provisioning now sends it with ids only.
vi.mock("../../../../auth/serverSession", () => ({
  getServerAuthSession: vi.fn(async () => ({ accessToken: "token", user: { id: "user-1", email: "owner@example.com", role: "Organization Admin" } })),
}));
vi.mock("../../../../auth/provisioning", () => ({
  provisionTenantForUser: vi.fn(async () => ({
    user: { id: "user-1", email: "owner@example.com", role: "Organization Admin" },
    organization: { id: "org-1", name: "Acme Clinic" },
    departmentId: "dept-1",
    workspaceId: "ws-1",
  })),
}));
vi.mock("../../../../repositories/supabaseEnterpriseRepositories", () => ({
  auditLogsRepository: { record: vi.fn(async () => undefined) },
  tenantScopeFromUser: vi.fn(() => ({})),
}));
const posthog = vi.hoisted(() => ({ identify: vi.fn(), capture: vi.fn(), flush: vi.fn(async () => undefined) }));
vi.mock("../../../../lib/posthog-server", () => ({ getPostHogClient: () => posthog }));

describe("POST /api/onboarding/provision analytics", () => {
  it("sends workspace_created with ids only, and no names or email", async () => {
    const { POST } = await import("./route");
    const response = await POST(new Request("https://example.test/api/onboarding/provision", {
      method: "POST",
      body: JSON.stringify({ organizationName: "Acme Clinic", sector: "healthcare", workspaceName: "Front desk" }),
    }));
    expect(response.status).toBe(200);
    expect(posthog.capture).toHaveBeenCalledWith({
      distinctId: "user-1",
      event: "workspace_created",
      properties: { organization_id: "org-1", workspace_id: "ws-1" },
    });
    const sent = JSON.stringify([...posthog.identify.mock.calls, ...posthog.capture.mock.calls]);
    expect(sent).not.toMatch(/Acme|Front desk|example\.com|@/);
  });
});
