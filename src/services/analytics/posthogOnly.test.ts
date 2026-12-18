// ANALYTICS-POSTHOG-ONLY (CLAUDE.md "Product Analytics: PostHog Only", 2026-12-17): PostHog is the one
// product analytics tool. These tests pin that Mixpanel is no longer a provider, a token or a query source.
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";
import { normalizeAnalyticsProvider } from "./providers";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");

describe("PostHog is the only analytics provider", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("does not accept 'mixpanel' as a provider name", () => {
    expect(normalizeAnalyticsProvider("mixpanel")).toBe("noop");
  });

  it("stays off when only a Mixpanel token is set", async () => {
    vi.stubEnv("NEXT_PUBLIC_ANALYTICS_DISABLED", "false");
    vi.stubEnv("NEXT_PUBLIC_ANALYTICS_PROVIDER", "auto");
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "");
    vi.stubEnv("NEXT_PUBLIC_MIXPANEL_TOKEN", "mixpanel_project_token");

    const { isAnalyticsEnabled } = await import("./config");
    expect(isAnalyticsEnabled()).toBe(false);
  });

  it("builds PostHog alone under 'auto', even if a Mixpanel token is still set", async () => {
    vi.stubEnv("NEXT_PUBLIC_ANALYTICS_DISABLED", "false");
    vi.stubEnv("NEXT_PUBLIC_ANALYTICS_PROVIDER", "auto");
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "posthog_public_project_token");
    vi.stubEnv("NEXT_PUBLIC_MIXPANEL_TOKEN", "mixpanel_project_token");

    const { createAnalyticsProvider } = await import("./config");
    const provider = createAnalyticsProvider();
    expect(provider.name).toBe("posthog");
    expect(provider.enabled).toBe(true);
  });

  it("no longer queries Mixpanel from the pilot portfolio route", () => {
    const routeSource = readFileSync(resolve(repoRoot, "src/app/api/admin/pilot-portfolio/route.ts"), "utf8");
    expect(routeSource).not.toMatch(/mixpanel/i);
  });

  it("ships no Mixpanel package", () => {
    const pkg = JSON.parse(readFileSync(resolve(repoRoot, "package.json"), "utf8"));
    expect({ ...pkg.dependencies, ...pkg.devDependencies }).not.toHaveProperty("mixpanel-browser");
  });
});
