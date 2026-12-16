import { describe, expect, it } from "vitest";
import { STAGING_SUPABASE_REF } from "./guard";
import { checkStagingSite, nextScriptPaths } from "./siteCheck";

const page = (scripts: string[]) => `<html><head>${scripts.map((s) => `<script src="${s}"></script>`).join("")}</head></html>`;

describe("nextScriptPaths", () => {
  it("finds each Next.js chunk once", () => {
    expect(nextScriptPaths(page(["/_next/static/chunks/a.js", "/_next/static/chunks/a.js", "/_next/static/chunks/b.js"]))).toEqual([
      "/_next/static/chunks/a.js",
      "/_next/static/chunks/b.js",
    ]);
  });
});

describe("checkStagingSite", () => {
  it("passes when a chunk points at the staging Supabase project", () => {
    expect(() =>
      checkStagingSite({ status: 200, url: "https://staging.triaxisventures.com/auth", html: page(["/_next/static/x.js"]), scripts: [`https://${STAGING_SUPABASE_REF}.supabase.co`] }),
    ).not.toThrow();
  });

  // Stack E2E has failed with only "does not point at the staging Supabase project" since 2026-11-30, the day
  // Vercel started refusing deploys. A page with no Next.js chunks (a block or login page) gives that same
  // message, so the error now says what the site served. It still refuses.
  it("still refuses a page with no Next.js chunks, and says what was served", () => {
    const run = () => checkStagingSite({ status: 402, url: "https://staging.triaxisventures.com/auth", html: "<html>Payment required</html>", scripts: [] });
    expect(run).toThrow(/Refusing to run outside staging: the site's code does not point at the staging Supabase project/);
    expect(run).toThrow(/GET \/auth answered 402 from staging\.triaxisventures\.com with 0 Next\.js scripts/);
    expect(run).toThrow(/not the AXXESS app/);
  });

  it("still refuses an app whose code points elsewhere, and does not blame a block page", () => {
    const run = () => checkStagingSite({ status: 200, url: "https://staging.triaxisventures.com/auth", html: page(["/_next/static/x.js"]), scripts: ["https://other.supabase.co"] });
    expect(run).toThrow(/does not point at the staging Supabase project/);
    expect(run).toThrow(/answered 200 from staging\.triaxisventures\.com with 1 Next\.js script\b/);
    expect(run).not.toThrow(/not the AXXESS app/);
  });

  it("still refuses production code first", () => {
    expect(() =>
      checkStagingSite({ status: 200, url: "https://staging.triaxisventures.com/auth", html: page(["/_next/static/x.js"]), scripts: ["https://vnliomnfabaicvvvfwia.supabase.co"] }),
    ).toThrow(/points at the production Supabase project/);
  });
});
