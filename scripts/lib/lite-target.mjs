// Decides whether a Lite Capacitor config points at the Lite surface. Replaces a plain
// `text.includes("lite.triaxisventures.com")` check, which any host that merely contains that
// string would pass (CodeQL js/incomplete-url-substring-sanitization).
export const LITE_HOST = "lite.triaxisventures.com";

// A URL that ends in the /lite route path: either a template whose base is an interpolation, such as
// `${process.env.NEXT_PUBLIC_APP_URL || "https://app.axxess.dev"}/lite`, or a URL literal handled
// below. A plain path such as "dist/lite" does not count.
const LITE_ROUTE_TEMPLATE = /\$\{[^}`]{1,300}\}\/lite`/;
// URL literals inside quotes or backticks.
const URL_LITERAL = /https?:\/\/[^\s"'`]{1,2048}/g;

export function pointsAtLiteSurface(configText) {
  if (LITE_ROUTE_TEMPLATE.test(configText)) return true;
  for (const [candidate] of configText.matchAll(URL_LITERAL)) {
    try {
      const url = new URL(candidate);
      if (url.hostname === LITE_HOST) return true;
      if (url.pathname === "/lite" || url.pathname.startsWith("/lite/")) return true;
    } catch {
      // not a URL after all; keep looking
    }
  }
  return false;
}
