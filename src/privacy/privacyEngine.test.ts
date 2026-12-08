import { describe, expect, it } from "vitest";
import { buildPrivacyExecutionPlan, maskPii, shouldCascadePrivacyAction, tokenizePersonalValue } from "./privacyEngine";

describe("privacy engine", () => {
  it("stays fast on a long digit-and-letter run with no @ (Sonar S8786)", () => {
    const input = "123456789a".repeat(20_000);
    const started = performance.now();
    maskPii(input);
    expect(performance.now() - started).toBeLessThan(500);
  });

  it("masks an address that directly follows a phone number", () => {
    for (const text of ["Call +1 202 555 0123alice@example.org", "Call +1 202 5550123alice@example.org"]) {
      const masked = maskPii(text);
      expect(masked.startsWith("Call [redacted]")).toBe(true);
      for (const piece of ["+1", "alice", "example.org", "202", "555", "0123"]) expect(masked).not.toContain(piece);
    }
  });

  it("masks a long run of space-separated phone numbers in full", () => {
    expect(maskPii("919876543210 919876543211 919876543212")).toBe("[redacted]");
  });

  it("masks a whole address even when its local part is longer than 64 characters", () => {
    const address = `${"a".repeat(70)}@example.org`;
    expect(maskPii(`Mail ${address} now`)).toBe("Mail [redacted] now");
  });

  it("stays fast on a long run with no @ (Sonar S8786)", () => {
    const started = performance.now();
    maskPii("a".repeat(100_000));
    expect(performance.now() - started).toBeLessThan(500);
  });

  it("masks and tokenizes personal data deterministically", () => {
    expect(maskPii("Contact ananya@nehm.example or +91 98765 43210")).toBe("Contact [redacted] or [redacted]");
    expect(tokenizePersonalValue("ananya@nehm.example", "org_ne_hm")).toBe(tokenizePersonalValue("ananya@nehm.example", "org_ne_hm"));
  });

  it("builds cascading erasure plans across data stores", () => {
    const request = {
      id: "privacy_1",
      organizationId: "org_ne_hm",
      requesterUserId: "user_admin",
      subjectUserId: "user_subject",
      type: "erasure" as const,
      status: "approved" as const,
      requestedAt: "2026-07-09T08:00:00.000Z",
    };

    expect(shouldCascadePrivacyAction(request)).toBe(true);
    expect(buildPrivacyExecutionPlan(request).map((step) => step.target)).toEqual([
      "database",
      "storage",
      "vector_index",
      "cache",
      "search_index",
      "analytics",
    ]);
  });
});
