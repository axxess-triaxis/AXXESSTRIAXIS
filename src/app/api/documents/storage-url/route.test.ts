// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const state = {
  session: null as null | { user: { id: string; organizationId: string; role: string }; accessToken?: string },
  audited: [] as unknown[],
};

vi.mock("../../../../auth/serverSession", () => ({
  getServerAuthSession: async () => state.session,
}));

vi.mock("../../../../repositories/supabaseEnterpriseRepositories", () => ({
  tenantScopeFromUser: (user: { id: string }) => ({ userId: user.id }),
  auditLogsRepository: {
    record: async (_scope: unknown, input: unknown) => {
      state.audited.push(input);
      return { id: "audit-1" };
    },
  },
}));

import { POST } from "./route";

const path = "organizations/org-1/documents/doc-1/versions/v1/report.pdf";

function request(body: Record<string, unknown>) {
  return new Request("http://localhost/api/documents/storage-url", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

// The file rule itself lives in the storage policy, so this only covers what the caller is told.
// scripts/verify-access-integrity.mjs proves the policy against real Storage.
describe("POST /api/documents/storage-url", () => {
  beforeEach(() => {
    state.session = { user: { id: "user-1", organizationId: "org-1", role: "Guest" }, accessToken: "user-token" };
    state.audited = [];
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon-key");
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("returns 404, not an outage status, when Storage refuses the caller this file", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ statusCode: "404", error: "not_found", message: "Object not found" }), { status: 400 })));

    const response = await POST(request({ action: "download", path }));

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: "Document not found." });
    expect(state.audited).toHaveLength(0);
  });

  it("still returns 503 when Storage itself fails", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("upstream down", { status: 500 })));

    const response = await POST(request({ action: "download", path }));

    expect(response.status).toBe(503);
  });

  it("does not report a refused upload as a missing document", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ statusCode: "403", error: "Unauthorized", message: "new row violates row-level security policy" }), { status: 400 })));

    const response = await POST(request({ action: "upload", path }));

    expect(response.status).toBe(503);
  });

  it("returns the signed link, signed with the caller's own token, when Storage allows it", async () => {
    const fetchMock = vi.fn(async (_url: string, _init?: RequestInit) => new Response(JSON.stringify({ signedURL: "/object/sign/x?token=y" }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    const response = await POST(request({ action: "download", path }));
    const body = await response.json() as { signedUrl?: string };

    expect(response.status).toBe(200);
    expect(body.signedUrl).toContain("/object/sign/x");
    expect((fetchMock.mock.calls[0][1]?.headers as Record<string, string>).Authorization).toBe("Bearer user-token");
  });
});
