import { beforeEach, describe, expect, it, vi } from "vitest";

// Gap 6 (2026-12-16): the sign-up route sent `sign_up_completed` to PostHog with the user's email address
// as the distinct id, which puts personal data into PostHog. The distinct id must be the Supabase user id,
// and with no id there is no server event (the client already sends its own, sanitised).
const auth = vi.hoisted(() => ({ response: undefined as Record<string, unknown> | undefined }));
vi.mock("../../../../auth/authApi", () => ({
  isSupabaseAuthApiConfigured: () => true,
  callSupabaseAuth: vi.fn(async () => auth.response),
}));
const posthog = vi.hoisted(() => ({ capture: vi.fn(), flush: vi.fn(async () => undefined) }));
vi.mock("../../../../lib/posthog-server", () => ({ getPostHogClient: () => posthog }));

const signUp = async () => {
  const { POST } = await import("./route");
  return POST(new Request("https://example.test/api/auth/sign-up", {
    method: "POST",
    body: JSON.stringify({ email: "New.User@Example.com", password: "a-long-password", displayName: "New User" }),
  }));
};

const sentText = () => JSON.stringify(posthog.capture.mock.calls);

describe("POST /api/auth/sign-up analytics", () => {
  beforeEach(() => {
    posthog.capture.mockClear();
  });

  it("identifies the sign-up by the Supabase user id, never by email (email confirmation on)", async () => {
    auth.response = { id: "user-123", email: "new.user@example.com", confirmation_sent_at: "2026-12-16T00:00:00Z" };
    const response = await signUp();
    expect(response.status).toBe(200);
    expect(posthog.capture).toHaveBeenCalledWith(expect.objectContaining({ distinctId: "user-123", event: "sign_up_completed" }));
    expect(sentText()).not.toMatch(/example\.com|@/i);
  });

  it("reads the id from a session response too (email confirmation off)", async () => {
    auth.response = { access_token: "t", user: { id: "user-456", email: "new.user@example.com" } };
    await signUp();
    expect(posthog.capture).toHaveBeenCalledWith(expect.objectContaining({ distinctId: "user-456" }));
    expect(sentText()).not.toMatch(/example\.com|@/i);
  });

  it("sends nothing when Supabase returns no user id", async () => {
    auth.response = undefined;
    const response = await signUp();
    expect(response.status).toBe(200);
    expect(posthog.capture).not.toHaveBeenCalled();
  });
});
