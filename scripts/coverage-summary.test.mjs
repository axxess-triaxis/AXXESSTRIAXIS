import { describe, expect, it } from "vitest";
import { coverageMarkdown } from "./coverage-summary.mjs";

const total = {
  lines: { total: 17451, covered: 11017, skipped: 0, pct: 63.13 },
  statements: { total: 20727, covered: 12719, skipped: 0, pct: 61.36 },
  functions: { total: 6009, covered: 3153, skipped: 0, pct: 52.47 },
  branches: { total: 17986, covered: 10004, skipped: 0, pct: 55.62 },
};

describe("coverageMarkdown", () => {
  it("renders the Vitest json-summary total as a table, statements first", () => {
    const markdown = coverageMarkdown({ total }, { sha: "abc1234" });
    expect(markdown).toContain("## Vitest coverage (abc1234)");
    expect(markdown).toContain("| Statements | 61.36% | 12719 / 20727 |");
    expect(markdown).toContain("| Branches | 55.62% | 10004 / 17986 |");
    expect(markdown).toContain("| Functions | 52.47% | 3153 / 6009 |");
    expect(markdown).toContain("| Lines | 63.13% | 11017 / 17451 |");
    expect(markdown.indexOf("Statements")).toBeLessThan(markdown.indexOf("Lines |"));
  });

  it("refuses a summary without a total", () => {
    expect(() => coverageMarkdown({})).toThrow(/no "total"/);
  });
});

describe("coverage-summary CLI", () => {
  it("reads only the fixed summary file under the working directory, ignoring any path argument", async () => {
    const { execFileSync } = await import("node:child_process");
    const { mkdtempSync, mkdirSync, writeFileSync } = await import("node:fs");
    const { join, resolve } = await import("node:path");
    const { tmpdir } = await import("node:os");
    const dir = mkdtempSync(join(tmpdir(), "coverage-summary-"));
    mkdirSync(join(dir, "coverage"));
    writeFileSync(join(dir, "coverage", "coverage-summary.json"), JSON.stringify({ total: { lines: { pct: 50, covered: 1, total: 2 } } }));
    const script = resolve(process.cwd(), "scripts/coverage-summary.mjs");
    const output = execFileSync(process.execPath, [script, "/etc/passwd"], { cwd: dir, env: { ...process.env, GITHUB_SHA: "" } }).toString();
    expect(output).toContain("| Lines | 50.00% | 1 / 2 |");
  });
});
