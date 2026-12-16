// Uploads the browser source maps of a production build to Grafana Faro (stack swiftcoupe1040,
// Faro app "AXXESS TRIaxis"), 2026-11-26.
//
// Runs from next.config.mjs `compiler.runAfterProductionCompile`. withSentryConfig wraps that hook
// and calls it *before* its own source map upload and deletion, so the maps exist here and are still
// deleted afterwards exactly as before -- nothing new is served publicly. Turbopack native debug IDs
// mean Sentry does not rewrite the built JS, so the maps uploaded here stay accurate.
//
// The bundle ID is the commit SHA; src/lib/observability/faro.ts sends the same SHA from the browser
// (NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA), which is how Faro matches an error to these maps.
//
// Never fails the build: any missing setting or upload error is logged and skipped. The API key is
// read by faro-cli from FARO_SOURCEMAP_API_KEY in the environment and never placed on a command line.
import { execFile } from "node:child_process";
import { readdir, rm } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";

export const FARO_SOURCEMAP_SETTINGS = {
  endpoint: "https://faro-api-prod-ap-south-1.grafana.net/faro/api/v1",
  appId: "2533",
  stackId: "1939884",
};

export function planFaroUpload({ distDir, env }) {
  if (!env.FARO_SOURCEMAP_API_KEY) return { skip: "FARO_SOURCEMAP_API_KEY is not set" };
  const bundleId = env.VERCEL_GIT_COMMIT_SHA?.trim();
  if (!bundleId) return { skip: "VERCEL_GIT_COMMIT_SHA is not set, so there is no bundle ID to match" };
  return {
    args: [
      "upload",
      "--endpoint",
      FARO_SOURCEMAP_SETTINGS.endpoint,
      "--app-id",
      FARO_SOURCEMAP_SETTINGS.appId,
      "--stack-id",
      FARO_SOURCEMAP_SETTINGS.stackId,
      "--bundle-id",
      bundleId,
      "--output-path",
      path.join(distDir, "static"),
      // Turbopack writes maps under static/chunks/...; faro-cli only searches the top folder without it.
      "--recursive",
      // faro-cli deletes each map after upload by default, before Sentry (which runs after this hook)
      // uploads them. Sentry stays the one that deletes the maps.
      "--keep-sourcemaps",
      "--gzip-contents",
    ],
  };
}

// A hung upload (faro-cli shells out to curl) must not hang `next build`: the timeout kills the child
// and rejects, which uploadFaroSourcemaps turns into "failed". The larger buffer keeps verbose CLI
// output from killing the child at execFile's 1 MiB default.
export const FARO_UPLOAD_EXEC_OPTIONS = { timeout: 5 * 60_000, maxBuffer: 16 * 1024 * 1024 };

// CLI output and error messages go to build logs; the API key must never appear there.
export function redactSecret(text, secret) {
  const value = String(text);
  return secret ? value.split(secret).join("[REDACTED]") : value;
}

function runNode(script, args) {
  const secret = process.env.FARO_SOURCEMAP_API_KEY;
  return new Promise((resolve, reject) => {
    execFile(process.execPath, [script, ...args], { env: process.env, ...FARO_UPLOAD_EXEC_OPTIONS }, (error, stdout, stderr) => {
      if (stdout) process.stdout.write(redactSecret(stdout, secret));
      if (stderr) process.stderr.write(redactSecret(stderr, secret));
      if (error) reject(error);
      else resolve();
    });
  });
}

// With --gzip-contents faro-cli writes <output-path>/<timestamp>.tar.gz and removes it only on success.
// After a timeout or failure it would stay in .next/static and be served, so any .tar.gz that was not
// there before the run is removed. Files that existed before are left alone.
// Cleanup fails closed: only a missing folder counts as empty; any other read error throws. If the
// folder cannot be read before the run, the upload is skipped. If removal cannot be verified after the
// run, the build fails rather than ship a source map archive -- the one case where Faro fails the build.
async function listArchives(fs, dir) {
  try {
    return new Set((await fs.readdir(dir)).filter((name) => name.endsWith(".tar.gz")));
  } catch (error) {
    if (error?.code === "ENOENT") return new Set();
    throw error;
  }
}

async function removeNewArchives(fs, dir, before) {
  const isNew = (name) => !before.has(name);
  for (const name of [...(await listArchives(fs, dir))].filter(isNew)) {
    await fs.rm(path.join(dir, name), { force: true });
  }
  const left = [...(await listArchives(fs, dir))].filter(isNew);
  if (left.length) throw new Error(`still present: ${left.join(", ")}`);
}

export async function uploadFaroSourcemaps({
  distDir = ".next",
  env = process.env,
  run = runNode,
  fs = { readdir, rm },
} = {}) {
  const plan = planFaroUpload({ distDir, env });
  if (plan.skip) {
    console.log(`[faro] Skipping source map upload: ${plan.skip}.`);
    return "skipped";
  }
  const outputDir = path.join(distDir, "static");
  let archivesBefore;
  try {
    archivesBefore = await listArchives(fs, outputDir);
  } catch (error) {
    console.warn(`[faro] Skipping source map upload: cannot read ${outputDir}: ${error?.message ?? error}`);
    return "failed";
  }
  // The upload never fails the build, but an archive left in the output folder would be deployed, so
  // the build fails when its removal cannot be verified, whatever the upload did. This used to be a
  // throw inside `finally` (SonarCloud javascript:S1143); the result is the same, written out.
  let result;
  try {
    const cli = createRequire(import.meta.url).resolve("@grafana/faro-cli/cli");
    await run(cli, plan.args);
    console.log("[faro] Source maps uploaded.");
    result = "uploaded";
  } catch (error) {
    let message;
    try {
      message = redactSecret(error?.message ?? error, env.FARO_SOURCEMAP_API_KEY);
    } catch {
      message = "(error message unavailable)";
    }
    console.warn(`[faro] Source map upload failed; the build continues: ${message}`);
    result = "failed";
  }
  try {
    await removeNewArchives(fs, outputDir, archivesBefore);
  } catch (error) {
    throw new Error(
      `[faro] Could not verify the source map archive was removed from ${outputDir}; failing the build so it is not deployed: ${error?.message ?? error}`,
    );
  }
  return result;
}
