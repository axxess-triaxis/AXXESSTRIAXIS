// Turns Vitest's coverage/coverage-summary.json into a Markdown table for the GitHub job summary.
//   node scripts/coverage-summary.mjs >> "$GITHUB_STEP_SUMMARY"
// It reads only coverage/coverage-summary.json under the working directory: no path is taken from
// the command line, so it cannot be pointed at another file.
// Used by .github/workflows/coverage.yml. No dependencies.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

export const SUMMARY_FILE = "coverage/coverage-summary.json";

const ROWS = [
  ["Statements", "statements"],
  ["Branches", "branches"],
  ["Functions", "functions"],
  ["Lines", "lines"],
];

export function coverageMarkdown(summary, { sha = "" } = {}) {
  const total = summary?.total;
  if (!total) throw new Error('Coverage summary has no "total" entry');
  const heading = sha ? `## Vitest coverage (${sha})` : "## Vitest coverage";
  const lines = [heading, "", "| Metric | Covered | Count |", "|---|---|---|"];
  for (const [label, key] of ROWS) {
    const entry = total[key];
    if (!entry) continue;
    lines.push(`| ${label} | ${Number(entry.pct).toFixed(2)}% | ${entry.covered} / ${entry.total} |`);
  }
  lines.push("", "Scope: `src/**/*.{ts,tsx}` without tests (vitest.config.mjs). Full report: the `coverage` artifact.");
  return `${lines.join("\n")}\n`;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const file = join(process.cwd(), SUMMARY_FILE);
  const sha = (process.env.GITHUB_SHA ?? "").slice(0, 7);
  process.stdout.write(coverageMarkdown(JSON.parse(readFileSync(file, "utf8")), { sha }));
}
