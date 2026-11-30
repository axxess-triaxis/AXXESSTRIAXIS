// Headers the worker sends to AXXESS. Staging sits behind Vercel Authentication, which answers 401
// before the app sees the request unless the automation bypass header is present (2026-11-26: the
// staging worker's old preview URL returned 410, and staging.triaxisventures.com returned
// 401 "Protected by Vercel Authentication" to a worker-style POST).
import { describe, expect, it } from "vitest";
import { workerHeaders } from "./http";

describe("workerHeaders", () => {
  it("sends the worker token and JSON content type", () => {
    expect(workerHeaders({ token: "t" })).toEqual({ Authorization: "Bearer t", "Content-Type": "application/json" });
  });

  it("adds the Vercel bypass header when a bypass value is set (staging)", () => {
    expect(workerHeaders({ token: "t", bypass: "b" })).toEqual({
      Authorization: "Bearer t",
      "Content-Type": "application/json",
      "x-vercel-protection-bypass": "b",
    });
  });

  it("leaves it out when the bypass value is empty (production has none)", () => {
    expect(workerHeaders({ token: "t", bypass: "" })).not.toHaveProperty("x-vercel-protection-bypass");
  });
});
