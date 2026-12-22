export type AnalyticsProviderName = "noop" | "posthog" | "auto";

export function normalizeAnalyticsProvider(value: string | undefined): AnalyticsProviderName {
  if (value === "posthog" || value === "auto") return value;
  return "noop";
}
