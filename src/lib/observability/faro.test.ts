import { beforeEach, describe, expect, it, vi } from "vitest";

// A plain function, not vi.fn: Vitest 5 fails a test whenever a vi.fn implementation throws, even
// when the code under test catches it, which would hide what the "never throws" case checks.
let calls: unknown[][] = [];
let impl: (...args: unknown[]) => void = () => {};
vi.mock("@grafana/faro-web-sdk", () => ({
  initializeFaro: (...args: unknown[]) => {
    calls.push(args);
    impl(...args);
  },
  getWebInstrumentations: () => ["web"],
}));

import { FARO_APP_NAME, getFaroConfig, startFaro } from "./faro";

describe("getFaroConfig", () => {
  it("is off without a collector URL", () => {
    expect(getFaroConfig({})).toBeNull();
    expect(getFaroConfig({ NEXT_PUBLIC_FARO_URL: "   " })).toBeNull();
  });

  it("maps the Vercel env and commit to environment, version and bundle ID", () => {
    expect(
      getFaroConfig({
        NEXT_PUBLIC_FARO_URL: "https://collector.example/collect/abc",
        NEXT_PUBLIC_VERCEL_ENV: "production",
        NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA: "21ab9c0f",
        NODE_ENV: "production",
      }),
    ).toEqual({
      url: "https://collector.example/collect/abc",
      app: { name: FARO_APP_NAME, version: "21ab9c0f", bundleId: "21ab9c0f", environment: "production" },
    });
  });

  it("falls back to NODE_ENV and leaves version unset off Vercel", () => {
    expect(getFaroConfig({ NEXT_PUBLIC_FARO_URL: "https://c.example", NODE_ENV: "test" })?.app).toEqual({
      name: FARO_APP_NAME,
      version: undefined,
      bundleId: undefined,
      environment: "test",
    });
  });
});

describe("startFaro", () => {
  beforeEach(() => {
    calls = [];
    impl = () => {};
  });

  it("does nothing without a collector URL", () => {
    expect(startFaro({})).toBe(false);
    expect(calls).toHaveLength(0);
  });

  it("initializes with the web instrumentations", () => {
    expect(startFaro({ NEXT_PUBLIC_FARO_URL: "https://c.example", NODE_ENV: "production" })).toBe(true);
    expect(calls[0]?.[0]).toEqual(expect.objectContaining({ url: "https://c.example", instrumentations: ["web"] }));
  });

  it("sets the bundle ID global Faro reads, matching the uploaded maps", () => {
    startFaro({ NEXT_PUBLIC_FARO_URL: "https://c.example", NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA: "abc123" });
    expect((globalThis as Record<string, unknown>)[`__faroBundleId_${FARO_APP_NAME}`]).toBe("abc123");
  });

  it("never throws if Faro fails to start", () => {
    impl = () => {
      throw new Error("boom");
    };
    expect(startFaro({ NEXT_PUBLIC_FARO_URL: "https://c.example", NODE_ENV: "production" })).toBe(false);
    expect(calls).toHaveLength(1);
  });
});
