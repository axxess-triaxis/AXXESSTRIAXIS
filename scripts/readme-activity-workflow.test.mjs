import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

// The README activity workflow opens its pull request with GITHUB_TOKEN, which starts no workflow, so it
// starts the workflows itself. Every check that `main`'s branch rules require must come from one of them,
// or GitHub refuses the merge ("the base branch policy prohibits the merge", run 49153022108).
//
// Required checks of the "Main Protection Ruleset", read from the GitHub API on 2026-12-15
// (rule updated 2026-12-10). Keep this list in step with the ruleset.
const REQUIRED_CHECKS = [
  "Build, Lint, Type Check",
  "CodeQL (javascript-typescript)",
  "CodeQL (java-kotlin)",
  "Secret Scan",
  "dependency-review",
  "pnpm Critical Vulnerability Gate",
];

const read = (name) => readFileSync(resolve(process.cwd(), ".github/workflows", name), "utf8");

/** Check names a workflow produces: each job's `name:`, with a `${{ matrix.language }}` expanded. */
function checkNames(text) {
  const names = [];
  const languages = [...text.matchAll(/^\s+- (javascript-typescript|java-kotlin|python|go|ruby|swift|actions)\s*$/gm)].map((m) => m[1]);
  for (const match of text.matchAll(/^ {4}name: (.+)$/gm)) {
    const name = match[1].trim().replace(/^["']|["']$/g, "");
    if (name.includes("${{ matrix.language }}")) {
      for (const language of languages) names.push(name.replace("${{ matrix.language }}", language));
    } else names.push(name);
  }
  return names;
}

/** Workflow files the README workflow starts with `gh workflow run <file>`. */
function startedWorkflows(text) {
  const started = new Set();
  for (const match of text.matchAll(/gh workflow run ([\w.-]+\.yml)/g)) started.add(match[1]);
  const list = text.match(/^\s+WORKFLOWS: "([^"]+)"/m);
  if (list) for (const file of list[1].split(/\s+/)) started.add(file);
  return [...started];
}

describe("README activity starts every required check", () => {
  const readme = read("readme-activity.yml");
  const started = startedWorkflows(readme);

  it.each(started)("%s can be started by workflow_dispatch", (file) => {
    expect(read(file)).toMatch(/^\s+workflow_dispatch:/m);
  });

  it("produces every check the branch rules require", () => {
    const produced = new Set(started.flatMap((file) => checkNames(read(file))));
    const missing = REQUIRED_CHECKS.filter((check) => !produced.has(check));
    expect(missing).toEqual([]);
  });
});
