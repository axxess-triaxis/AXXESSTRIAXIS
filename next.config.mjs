// Sentry 11 moved the build-time wrapper out of the package root into the "config" entry point.
import { withSentryConfig } from "@sentry/nextjs/config";
import { uploadFaroSourcemaps } from "./scripts/faro-sourcemaps.mjs";
// The AXXESS Suite kit's guard (plan step 20), vendored as TypeScript: Node 22.18+ strips its types.
import { findPublicSecrets } from "./src/lib/suite-kit/envGuard.ts";

// NEXT_PUBLIC_* values are inlined into the browser bundle. Refuse to build when one holds a
// secret-shaped value (a Supabase secret or service_role key, a GitHub token, a private key).
// Values are never printed, only which variable is wrong and why.
const publicSecretLeaks = findPublicSecrets(process.env);
if (publicSecretLeaks.length > 0) {
  throw new Error(`Refusing to build: public env vars contain secrets:\n- ${publicSecretLeaks.join("\n- ")}`);
}

const contentSecurityPolicy = [
  "default-src 'self'",
  // https://connect.facebook.net: the Facebook JS SDK script itself (layout.tsx's
  // "facebook-jssdk" Script, gated on NEXT_PUBLIC_META_APP_ID). Without this the SDK's own
  // <script src> is silently dropped by the browser -- confirmed live in this pass: the inline
  // fbAsyncInit assignment ran fine under the existing 'unsafe-inline', but the SDK file itself
  // never loaded (no connect.facebook.net request, window.FB stayed undefined) until this
  // domain was allowlisted.
  "script-src 'self' 'unsafe-eval' 'unsafe-inline' https://connect.facebook.net",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  // https://graph.facebook.com / https://www.facebook.com: FB.init()/FB.api() calls the SDK
  // itself makes once loaded (login status, XFBML rendering) -- same reasoning as script-src above.
  // https://*.ingest.us.sentry.io: the Sentry browser SDK's error/tracing beacon (instrumentation-client.ts).
  // Same failure mode as the Facebook SDK note above -- without this in connect-src, Sentry.init()
  // runs fine but every captureException/transaction POST is silently blocked by the browser.
  // https://faro-collector-prod-ap-south-1.grafana.net: the Grafana Faro collector
  // (src/lib/observability/faro.ts, on only when NEXT_PUBLIC_FARO_URL is set). Same failure mode.
  "connect-src 'self' https://*.supabase.co https://api.mixpanel.com https://*.mixpanel.com https://us.i.posthog.com https://us-assets.i.posthog.com https://app.posthog.com https://*.posthog.com https://graph.facebook.com https://www.facebook.com https://*.ingest.us.sentry.io https://faro-collector-prod-ap-south-1.grafana.net",
  // Facebook Login/social plugins render inside Meta-hosted iframes -- with no frame-src directive
  // this falls back to default-src 'self' and silently blocks them, same failure mode as above.
  "frame-src https://www.facebook.com https://staticxx.facebook.com",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  typedRoutes: true,
  skipTrailingSlashRedirect: true,
  // Grafana Faro source map upload (scripts/faro-sourcemaps.mjs). withSentryConfig runs this hook
  // before its own upload and deletion of the browser maps, so Faro gets them and they are still
  // deleted afterwards. Skips unless FARO_SOURCEMAP_API_KEY is set; never fails the build.
  compiler: {
    runAfterProductionCompile: async ({ distDir }) => {
      await uploadFaroSourcemaps({ distDir });
    },
  },
  // Real document extraction (documentTextExtraction.ts) depends on @napi-rs/canvas, a native
  // (prebuilt binary) addon pdf-parse's internal pdfjs-dist uses for PDF page rendering/OCR.
  // Without this, Turbopack tries to bundle it into JS instead of leaving it as a real
  // node_modules dependency -- confirmed live 2026-07-31: POST /api/documents/extract crashed in
  // production with "ReferenceError: DOMMatrix is not defined" ("Cannot find module
  // '@napi-rs/canvas'"), even though it installs and runs correctly locally and in tests.
  // serverExternalPackages tells Next.js to leave these as real require()s so Vercel's file
  // tracing includes their actual (including native) files in the deployed function bundle.
  serverExternalPackages: ["@napi-rs/canvas", "pdfjs-dist", "pdf-parse", "tesseract.js", "mammoth", "langsmith"],
  // serverExternalPackages alone wasn't enough for @napi-rs/canvas specifically: confirmed via the
  // actual build trace (route.js.nft.json) that pdf-parse/pdfjs-dist get traced (21/3 files) but
  // @napi-rs/canvas gets zero -- its js-binding.js resolves the platform-specific native binary
  // via runtime detection (readFileSync/execSync), not a static require() string, so @vercel/nft's
  // static analysis can't find it. Force-include the Linux x64 glibc binary specifically (Vercel's
  // serverless runtime architecture) for the one route that actually triggers canvas usage (OCR
  // fallback rendering).
  outputFileTracingIncludes: {
    // Staging 2026-11-19: the trace held the binary but not the @napi-rs/canvas package itself, which
    // pdfjs-dist loads through a runtime require ("Cannot find module '@napi-rs/canvas'"). Include
    // the package and the paths it is resolved from: pdfjs-dist's own node_modules, and the binary
    // next to the canvas package.
    "/api/documents/extract": [
      "./node_modules/.pnpm/@napi-rs+canvas-linux-x64-gnu@*/node_modules/@napi-rs/canvas-linux-x64-gnu/**/*",
      "./node_modules/.pnpm/@napi-rs+canvas@*/node_modules/@napi-rs/canvas/**/*",
      "./node_modules/.pnpm/@napi-rs+canvas@*/node_modules/@napi-rs/canvas-linux-x64-gnu/**/*",
      "./node_modules/.pnpm/pdfjs-dist@*/node_modules/@napi-rs/canvas/**/*",
      // pdfjs-dist loads its worker by a runtime path, so the trace misses it (staging 2026-11-19:
      // "Setting up fake worker failed: Cannot find module .../legacy/build/pdf.worker.mjs").
      "./node_modules/.pnpm/pdfjs-dist@*/node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs",
    ],
  },
  async rewrites() {
    return [
      {
        source: "/ingest/static/:path*",
        destination: "https://us-assets.i.posthog.com/static/:path*",
      },
      {
        source: "/ingest/array/:path*",
        destination: "https://us-assets.i.posthog.com/array/:path*",
      },
      {
        source: "/ingest/:path*",
        destination: "https://us.i.posthog.com/:path*",
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: contentSecurityPolicy },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default withSentryConfig(nextConfig, {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  authToken: process.env.SENTRY_AUTH_TOKEN,
  widenClientFileUpload: true,
  silent: !process.env.CI,
});
