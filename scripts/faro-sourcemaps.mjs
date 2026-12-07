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
async function listArchives(dir) {
  try {
    return new Set((await readdir(dir)).filter((name) => name.endsWith(".tar.gz")));
  } catch {
    return new Set();
  }
}

async function removeNewArchives(dir, before) {
  for (const name of await listArchives(dir)) {
    if (!before.has(name)) await rm(path.join(dir, name), { force: true });
  }
}

export async function uploadFaroSourcemaps({ distDir = ".next", env = process.env, run = runNode } = {}) {
  const plan = planFaroUpload({ distDir, env });
  if (plan.skip) {
    console.log(`[faro] Skipping source map upload: ${plan.skip}.`);
    return "skipped";
  }
  const outputDir = path.join(distDir, "static");
  const archivesBefore = await listArchives(outputDir);
  try {
    const cli = createRequire(import.meta.url).resolve("@grafana/faro-cli/cli");
    await run(cli, plan.args);
    console.log("[faro] Source maps uploaded.");
    return "uploaded";
  } catch (error) {
    const message = redactSecret(error?.message ?? error, env.FARO_SOURCEMAP_API_KEY);
    console.warn(`[faro] Source map upload failed; the build continues: ${message}`);
    return "failed";
  } finally {
    try {
      await removeNewArchives(outputDir, archivesBefore);
    } catch (error) {
      console.warn(`[faro] Could not remove the upload archive from ${outputDir}: ${error?.message ?? error}`);
    }
  }
}
