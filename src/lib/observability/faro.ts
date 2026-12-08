import { getWebInstrumentations, initializeFaro } from "@grafana/faro-web-sdk";

// Grafana Faro (frontend observability), stack swiftcoupe1040, Faro app "AXXESS TRIaxis" (appId 2533).
// Off unless NEXT_PUBLIC_FARO_URL (the app's collector URL from Grafana Frontend Observability) is set,
// so local, CI and any deploy without it behave exactly as before.
export const FARO_APP_NAME = "AXXESS TRIaxis";

export type FaroEnv = {
  NEXT_PUBLIC_FARO_URL?: string;
  NEXT_PUBLIC_VERCEL_ENV?: string;
  NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA?: string;
  NODE_ENV?: string;
};

export type FaroConfig = {
  url: string;
  app: { name: string; version?: string; bundleId?: string; environment: string };
};

export function getFaroConfig(env: FaroEnv): FaroConfig | null {
  const url = env.NEXT_PUBLIC_FARO_URL?.trim();
  if (!url) return null;
  const sha = env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA?.trim() || undefined;
  return {
    url,
    app: {
      name: FARO_APP_NAME,
      version: sha,
      // Same value scripts/faro-sourcemaps.mjs uploads the maps under (VERCEL_GIT_COMMIT_SHA).
      bundleId: sha,
      environment: env.NEXT_PUBLIC_VERCEL_ENV?.trim() || env.NODE_ENV || "development",
    },
  };
}

// Faro reads the bundle ID from this global (faro-core getBundleId); its CLI would normally prepend a
// snippet to every built file to set it, which shifts line-1 columns and breaks the Sentry maps.
// Setting it here at runtime does the same job without touching the build output.
function setBundleIdGlobal(bundleId: string | undefined) {
  if (!bundleId) return;
  (globalThis as Record<string, unknown>)[`__faroBundleId_${FARO_APP_NAME}`] = bundleId;
}

// NEXT_PUBLIC_* values must be read by their literal names here so Next inlines them into the
// client bundle; passing process.env through as an object would leave them undefined in the browser.
export function readFaroEnv(): FaroEnv {
  return {
    NEXT_PUBLIC_FARO_URL: process.env.NEXT_PUBLIC_FARO_URL,
    NEXT_PUBLIC_VERCEL_ENV: process.env.NEXT_PUBLIC_VERCEL_ENV,
    NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA: process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA,
    NODE_ENV: process.env.NODE_ENV,
  };
}

// Warn, never throw: a throw in client bootstrap stops hydration (see the PostHog note in
// instrumentation-client.ts, ledger #77).
export function startFaro(env: FaroEnv = readFaroEnv()): boolean {
  const config = getFaroConfig(env);
  if (!config) return false;
  try {
    setBundleIdGlobal(config.app.bundleId);
    initializeFaro({ ...config, instrumentations: getWebInstrumentations() });
    return true;
  } catch (error) {
    if (env.NODE_ENV === "development") console.warn("Grafana Faro failed to start", error);
    return false;
  }
}
