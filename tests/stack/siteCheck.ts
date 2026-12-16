// Checks that the site's own code points at the staging database, and says what the site served when it
// does not. The decision is guard.ts's assertStagingBundle, unchanged; this file only adds the evidence.
import { assertStagingBundle } from "./guard";

export type SiteResponse = {
  /** HTTP status of GET /auth. */
  status: number;
  /** Final URL of GET /auth, after redirects. */
  url: string;
  html: string;
  /** Bodies of the Next.js chunks the page references. */
  scripts: string[];
};

export function nextScriptPaths(html: string): string[] {
  return [...new Set(html.match(/\/_next\/static\/[^"\\]+\.js/g) ?? [])];
}

export function checkStagingSite(site: SiteResponse): void {
  try {
    assertStagingBundle(site.scripts);
  } catch (error) {
    let host = site.url;
    try {
      host = new URL(site.url).host;
    } catch {
      // keep the raw value
    }
    const count = nextScriptPaths(site.html).length;
    const served = `GET /auth answered ${site.status} from ${host} with ${count} Next.js script${count === 1 ? "" : "s"}`;
    const hint = count === 0 ? "; the page is not the AXXESS app (for example a hosting block or login page)" : "";
    throw new Error(`${(error as Error).message} (${served}${hint})`, { cause: error });
  }
}
