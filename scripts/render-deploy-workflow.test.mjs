// @vitest-environment node
// Keeps deploy-render.yml in step with render.yaml: every staging service has exactly one job, each
// job waits for this run's commit, and nothing deploys without being started by hand.
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const root = path.resolve(import.meta.dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8").replaceAll("\r\n", "\n");
const workflow = read(".github/workflows/deploy-render.yml");
const services = [...read("render.yaml").matchAll(/^ {4}name: (\S+)$/gm)].map((match) => match[1]);

const body = workflow.slice(workflow.indexOf("\njobs:\n") + "\njobs:\n".length);
const jobs = Object.fromEntries(
  body.split(/\n(?= {2}[a-z-]+:\n)/).map((part) => [part.trimStart().split(":")[0], part]),
);
const { "main-only": mainOnly, ...deploys } = jobs;

describe("deploy-render.yml", () => {
  it("has one deploy job for each service in render.yaml", () => {
    expect(services).toHaveLength(3);
    expect(Object.keys(deploys).map((id) => `axxess-${id}-staging`).sort()).toEqual([...services].sort());
  });

  it("runs only when started by hand, while Render build minutes are limited", () => {
    const triggers = workflow.match(/\non:\n((?: {2}.*\n)+)/)?.[1] ?? "";
    expect(triggers.match(/^ {2}\w+:/gm)).toEqual(["  workflow_dispatch:"]);
  });

  it("refuses to run from a branch other than main", () => {
    expect(mainOnly).toContain('if [ "$REF" != "refs/heads/main" ]');
    for (const job of Object.values(deploys)) expect(job).toContain("needs: main-only");
  });

  it.each(Object.keys(deploys))("%s targets its own service and waits for this commit", (id) => {
    const job = deploys[id];
    expect(job).toMatch(/uses: axxess-triaxis\/axxess-workflows\/\.github\/workflows\/render-deploy\.yml@[0-9a-f]{40} /);
    expect(job).toContain("stage: staging\n");
    expect(job).toContain(`service-url: https://axxess-${id}-staging.onrender.com\n`);
    expect(job).toContain("health-path: /api/version\n");
    expect(job).toContain(`expect-text: '"commit":"\${{ github.sha }}"'\n`);
    expect(job).toContain(`secrets.RENDER_DEPLOY_HOOK_${id.toUpperCase()}_STAGING }}`);
  });
});
