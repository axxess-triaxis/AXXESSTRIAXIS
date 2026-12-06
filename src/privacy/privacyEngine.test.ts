import { describe, expect, it } from "vitest";
import { buildPrivacyExecutionPlan, maskPii, shouldCascadePrivacyAction, tokenizePersonalValue } from "./privacyEngine";

describe("privacy engine", () => {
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
