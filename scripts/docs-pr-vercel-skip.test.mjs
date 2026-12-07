// @vitest-environment node
// Merge When Ready exception for docs-only PRs (CLAUDE.md, adopted 2026-11-26,
// docs/readiness/DOCS_PR_VERCEL_STATUS_CLOSEOUT_2026_11_26.md).
// vercel.json stops Git deployments for `docs/**` branches, but Vercel's consolidated commit status
// is still posted and stays pending forever (seen on #582, #592, #597). It may count as the usual
// skip only when the branch deploys nothing, every changed file is documentation, no per-project
// Vercel status exists, and the summary status is that exact pending one.
import { describe, expect, it } from "vitest";
import {
  SUMMARY_CONTEXT,
  SUMMARY_PENDING_DESCRIPTION,
  changedPaths,
  checkDocsPrVercelSkip,
  globMatches,
  isDocsFile,
  nextLink,
  parsePrNumber,
  safeApiUrl,
} from "./docs-pr-vercel-skip.mjs";

const pendingSummary = { context: SUMMARY_CONTEXT, state: "pending", description: SUMMARY_PENDING_DESCRIPTION };
const base = {
  branch: "docs/agent-prs-deploy-records",
  files: ["docs/readiness/DEPLOY.md", "README.md"],
  statuses: [pendingSummary],
};

describe("checkDocsPrVercelSkip", () => {
  it("allows the real #597 shape: docs branch, docs files, only the pending summary", () => {
    expect(checkDocsPrVercelSkip(base)).toEqual({ ok: true, exception_needed: true, problems: [] });
  });

  it("names the exact status Vercel posts", () => {
    expect(SUMMARY_CONTEXT).toBe("Vercel Deployments – AXXESS TRIaxis powered by Triaxis Ventures");
    expect(SUMMARY_PENDING_DESCRIPTION).toBe("Required and affected projects deploying");
  });

  it("is not needed when there is no Vercel status at all", () => {
    expect(checkDocsPrVercelSkip({ ...base, statuses: [] })).toEqual({ ok: true, exception_needed: false, problems: [] });
  });

  // Review finding (#599): ok:true must never be printed for a PR that is not docs-only, even when the
  // summary is absent or successful, so the output cannot be recorded as exception evidence.
  it.each([[[]], [[{ context: SUMMARY_CONTEXT, state: "success", description: "All required and affected projects deployed" }]]])(
    "refuses a code PR even when the summary is absent or successful (%#)",
    (statuses) => {
      const r = checkDocsPrVercelSkip({ branch: "feat/x", files: ["src/app/page.tsx"], statuses });
      expect(r.ok).toBe(false);
      expect(r.exception_needed).toBe(false);
    },
  );

  it("refuses an unknown Vercel status, such as a renamed summary", () => {
    const renamed = { context: "Vercel Deployments – Renamed Team", state: "pending", description: SUMMARY_PENDING_DESCRIPTION };
    const r = checkDocsPrVercelSkip({ ...base, statuses: [renamed] });
    expect(r.ok).toBe(false);
    expect(r.problems.join(" ")).toMatch(/renamed/);
  });

  it("refuses a branch that is not disabled in vercel.json", () => {
    const r = checkDocsPrVercelSkip({ ...base, branch: "feat/docs-page" });
    expect(r.ok).toBe(false);
    expect(r.problems.join(" ")).toMatch(/deploys on Git/);
  });

  it("refuses a dependabot branch (the exception is for docs PRs only)", () => {
    const r = checkDocsPrVercelSkip({ ...base, branch: "dependabot/npm_and_yarn/next-16.0.0", files: ["package.json"] });
    expect(r.ok).toBe(false);
  });

  it.each([["src/app/page.tsx"], ["vercel.json"], [".github/workflows/ci.yml"], ["docs/site/app.ts"], ["scripts/x.mjs"], ["docs/tools/update.bash"], ["docs/tools/run.rb"], ["docs/native/a.c"], ["docs/tools/runme"], ["docs/site/page.html"]])(
    "refuses a docs branch that changes %s",
    (file) => {
      const r = checkDocsPrVercelSkip({ ...base, files: ["docs/a.md", file] });
      expect(r.ok).toBe(false);
      expect(r.problems.join(" ")).toContain(file);
    },
  );

  it("allows .md files outside docs/ and any file under docs/", () => {
    expect(checkDocsPrVercelSkip({ ...base, files: ["CONTRIBUTING.md", "apps/mobile/README.md", "docs/img/a.png"] }).ok).toBe(true);
  });

  it("refuses an empty file list", () => {
    expect(checkDocsPrVercelSkip({ ...base, files: [] }).ok).toBe(false);
  });

  it("refuses when any per-project Vercel status exists (a deployment ran)", () => {
    const r = checkDocsPrVercelSkip({
      ...base,
      statuses: [pendingSummary, { context: "Vercel – axxesstriaxis", state: "success", description: "Deployment has completed" }],
    });
    expect(r.ok).toBe(false);
  });

  it.each([
    ["failure", SUMMARY_PENDING_DESCRIPTION],
    ["error", SUMMARY_PENDING_DESCRIPTION],
    ["pending", "Some projects failed"],
  ])("refuses the summary status when state=%s description=%s", (state, description) => {
    expect(checkDocsPrVercelSkip({ ...base, statuses: [{ context: SUMMARY_CONTEXT, state, description }] }).ok).toBe(false);
  });

  it("uses the latest summary status (GitHub lists newest first)", () => {
    const failedLater = { context: SUMMARY_CONTEXT, state: "failure", description: "x" };
    expect(checkDocsPrVercelSkip({ ...base, statuses: [failedLater, pendingSummary] }).ok).toBe(false);
    expect(checkDocsPrVercelSkip({ ...base, statuses: [pendingSummary, failedLater] }).ok).toBe(true);
  });

  it("treats a successful summary as fine", () => {
    const ok = { context: SUMMARY_CONTEXT, state: "success", description: "All required and affected projects deployed" };
    expect(checkDocsPrVercelSkip({ ...base, statuses: [ok] }).ok).toBe(true);
  });
});

describe("helpers", () => {
  it("checks both paths of a rename (review finding: code renamed into docs/)", () => {
    const paths = changedPaths([{ filename: "docs/page.md", previous_filename: "src/app/page.tsx" }, { filename: "docs/a.md" }]);
    expect(paths).toEqual(["docs/page.md", "src/app/page.tsx", "docs/a.md"]);
    expect(checkDocsPrVercelSkip({ ...base, files: paths }).ok).toBe(false);
    expect(checkDocsPrVercelSkip({ ...base, files: changedPaths([{ filename: "docs/b.md", previous_filename: "docs/a.md" }]) }).ok).toBe(true);
  });

  it("accepts only the documentation types under docs/", () => {
    for (const f of ["docs/a.md", "docs/a.png", "docs/a.JPG", "docs/a.pdf", "docs/a.json", "docs/a.tsv", "docs/a.txt", "x/README.md"]) {
      expect(isDocsFile(f)).toBe(true);
    }
    for (const f of ["docs/a.sh", "docs/Makefile", "docs/a.svg", "src/a.json", "README.txt"]) expect(isDocsFile(f)).toBe(false);
  });

  it("matches branch globs like Vercel without path.matchesGlob (works on Node 22.0)", () => {
    expect(globMatches("docs/x", "docs/**")).toBe(true);
    expect(globMatches("docs/a/b", "docs/**")).toBe(true);
    expect(globMatches("dependabot/npm_and_yarn/next-16.0.0", "dependabot/**")).toBe(true);
    expect(globMatches("feat/docs", "docs/**")).toBe(false);
    expect(globMatches("docsx/a", "docs/**")).toBe(false);
    expect(globMatches("docs/a/b", "docs/*")).toBe(false);
    expect(globMatches("release.1", "release.?")).toBe(true);
    expect(globMatches("releasex1", "release.1")).toBe(false);
  });
});

describe("input and pagination (SonarCloud S7044, S8476, S8786)", () => {
  it("accepts only a positive PR number", () => {
    expect(parsePrNumber(["601"])).toBe(601);
    expect(parsePrNumber(["--repo", "x/y", "12"])).toBe(12);
    for (const argv of [[], ["0"], ["../../users"], ["12abc"], ["99999999"]]) expect(parsePrNumber(argv)).toBeUndefined();
  });

  it("follows only rel=next links back to the same API", () => {
    const api = "https://api.github.com/repos/axxess-triaxis/AXXESSTRIAXIS";
    expect(nextLink(`<${api}/pulls/1/files?page=2>; rel="next", <${api}/pulls/1/files?page=3>; rel="last"`)).toBe(`${api}/pulls/1/files?page=2`);
    expect(nextLink(`<${api}/pulls/1/files?page=1>; rel="prev"`)).toBeUndefined();
    // GitHub's real form (seen 2026-12-07 on this repository): the numeric repository route.
    const numeric = "https://api.github.com/repositories/1287085226/pulls/1/files?per_page=100&page=2";
    expect(nextLink(`<${numeric}>; rel="next", <${numeric.replace("page=2", "page=5")}>; rel="last"`)).toBe(numeric);
    // A next link elsewhere fails closed instead of ending the list early.
    expect(() => nextLink('<https://evil.example/x>; rel="next"')).toThrow(/refusing/);
    expect(() => nextLink('<https://api.github.com/repositories/999/pulls/1/files?page=2>; rel="next"')).toThrow(/refusing/);
    expect(() => nextLink('<https://api.github.com/repos/axxess-triaxis/AXXESSTRIAXIS/../../users>; rel="next"')).toThrow();
    expect(nextLink(null)).toBeUndefined();
    expect(nextLink("<".repeat(50000))).toBeUndefined();
  });
});

describe("safeApiUrl", () => {
  it("allows only this repository on GitHub's API", () => {
    expect(safeApiUrl("https://api.github.com/repos/axxess-triaxis/AXXESSTRIAXIS/pulls/1")).toBe("https://api.github.com/repos/axxess-triaxis/AXXESSTRIAXIS/pulls/1");
    for (const u of ["http://api.github.com/repos/axxess-triaxis/AXXESSTRIAXIS/pulls/1", "https://api.github.com/repos/other/repo/pulls/1", "https://api.github.com.evil.example/repos/axxess-triaxis/AXXESSTRIAXIS/pulls/1"]) {
      expect(() => safeApiUrl(u)).toThrow(/refusing/);
    }
  });
});
