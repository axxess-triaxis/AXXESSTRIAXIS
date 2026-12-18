import { MockAnalyticsProvider } from "./MockAnalyticsProvider";
import { PostHogAnalyticsProvider } from "./PostHogAnalyticsProvider";
import { normalizeAnalyticsProvider } from "./providers";
import type { AnalyticsProvider, AnalyticsRuntime } from "./types";
import { publicDeployEnvironment } from "../../lib/deployEnv";

// 2026-08-14: founder corrected in live review -- the real current beta line is 0.7.0-beta, not
// 0.6.0-beta. package.json's "version" field had not been bumped since an earlier milestone and was
// itself the stale value; this and package.json are now both synced to the founder-confirmed 0.7.0-beta.
export const releaseVersion = "0.7.0-beta";
export const appVersion = process.env.NEXT_PUBLIC_AXXESS_APP_VERSION ?? "0.7.0";

export function getAnalyticsEnvironment() {
  return publicDeployEnvironment();
}

export function isAnalyticsEnabled() {
  return (
    process.env.NEXT_PUBLIC_ANALYTICS_DISABLED !== "true" &&
    normalizeAnalyticsProvider(process.env.NEXT_PUBLIC_ANALYTICS_PROVIDER) !== "noop" &&
    Boolean(process.env.NEXT_PUBLIC_POSTHOG_KEY)
  );
}

export function createAnalyticsProvider(): AnalyticsProvider {
  if (typeof window === "undefined") return new MockAnalyticsProvider();
  if (!isAnalyticsEnabled()) return new MockAnalyticsProvider();
  const requestedProvider = normalizeAnalyticsProvider(process.env.NEXT_PUBLIC_ANALYTICS_PROVIDER);

  // PostHog is the one product analytics tool (CLAUDE.md "Product Analytics: PostHog Only",
  // 2026-12-17). "posthog" and "auto" both build it when its key is set; Mixpanel was removed.
  if (requestedProvider === "posthog" || requestedProvider === "auto") {
    return process.env.NEXT_PUBLIC_POSTHOG_KEY
      ? new PostHogAnalyticsProvider(process.env.NEXT_PUBLIC_POSTHOG_KEY, process.env.NEXT_PUBLIC_POSTHOG_HOST)
      : new MockAnalyticsProvider();
  }
  return new MockAnalyticsProvider();
}

export function analyticsRuntime(provider: AnalyticsProvider): AnalyticsRuntime {
  return {
    enabled: provider.enabled,
    providerName: provider.name,
    releaseVersion,
    appVersion,
  };
}
