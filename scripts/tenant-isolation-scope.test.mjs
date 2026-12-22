import { existsSync, readFileSync } from "node:fs";
import { matchesGlob, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import config from "../vitest.config.mjs";

// `Security Isolation Tests (advisory)` (security-isolation-tests.yml) runs with continue-on-error, so it
// can never block a merge. These files are only enforced because `pnpm run test`, inside the required
// `Build, Lint, Type Check` check (ci.yml), runs them too. This test keeps that true: every file the
// advisory job lists must exist, match Vitest's default include and not be excluded (gap 5, 2026-12-16).
const DEFAULT_INCLUDE = "**/*.{test,spec}.?(c|m)[jt]s?(x)";

const workflow = readFileSync(resolve(process.cwd(), ".github/workflows/security-isolation-tests.yml"), "utf8");
const block = workflow.slice(workflow.indexOf("pnpm exec vitest run"));
const files = [...block.matchAll(/^\s+"?([\w./[\]-]+\.test\.m?[jt]sx?)"?\s*$/gm)].map((m) => m[1]);

describe("tenant isolation files run in the required check", () => {
  it("finds the advisory job's file list", () => {
    expect(files.length).toBeGreaterThanOrEqual(6);
  });

  it("uses Vitest's default include (no include list narrows it)", () => {
    expect(config.test.include).toBeUndefined();
  });

  it.each(files)("%s exists, is included and is not excluded", (file) => {
    expect(existsSync(resolve(process.cwd(), file))).toBe(true);
    // matchesGlob treats [ ] as a class; Vitest matches the literal path, so escape them for the check.
    const literal = file.replace(/[[\]]/g, "_");
    expect(matchesGlob(literal, DEFAULT_INCLUDE.replace("?(c|m)", "{,c,m}").replace("[jt]s?(x)", "{js,jsx,ts,tsx}"))).toBe(true);
    const excludedBy = config.test.exclude.filter((pattern) => matchesGlob(file, pattern));
    expect(excludedBy).toEqual([]);
  });

  it("is part of the required ci.yml test step", () => {
    const ci = readFileSync(resolve(process.cwd(), ".github/workflows/ci.yml"), "utf8");
    expect(ci).toMatch(/name: Build, Lint, Type Check[\s\S]*run: pnpm run test\n/);
  });
});
