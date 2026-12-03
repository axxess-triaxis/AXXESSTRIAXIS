// Decides whether a Lite Capacitor config points at the Lite surface. Replaces a plain
// `text.includes("lite.triaxisventures.com")` check, which any host that merely contains that
// string would pass (CodeQL js/incomplete-url-substring-sanitization).
export const LITE_HOST = "lite.triaxisventures.com";

// A string literal or template that ends in the /lite route path, e.g. `${base}/lite`.
const LITE_ROUTE_LITERAL = /\/lite["'`]/;
// URL literals inside quotes or backticks.
const URL_LITERAL = /https?:\/\/[^\s"'`]{1,2048}/g;

export function pointsAtLiteSurface(configText) {
  if (LITE_ROUTE_LITERAL.test(configText)) return true;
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
