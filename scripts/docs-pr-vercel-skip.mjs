#!/usr/bin/env node
// Checks the one Merge When Ready exception for docs-only PRs (CLAUDE.md, "Merge When Ready",
// condition 2; adopted 2026-11-26, docs/readiness/DOCS_PR_VERCEL_STATUS_CLOSEOUT_2026_11_26.md).
//
// vercel.json `git.deploymentEnabled` stops Git deployments for `docs/**` branches (PR #590), but
// Vercel's opt-in consolidated commit status is still posted on them and never resolves. This
// script says whether a PR is docs-only in the sense of that exception, and whether the exception
// is needed for it. It does not check the PR's other checks; Merge When Ready still needs every
// other check passed.
//
// Usage: GITHUB_TOKEN=... node scripts/docs-pr-vercel-skip.mjs <pr-number>   (axxess-triaxis/AXXESSTRIAXIS only)
//   (locally: $env:GITHUB_TOKEN = gh auth token)
// Prints {"ok":true,...} and exits 0 only when every docs-only condition holds. "exception_needed"
// says whether the never-ending pending status is present. Anything else exits 1 with the problems.
// Read-only: GitHub REST GET requests only. It refuses when the head moves during the read or the
// file list is incomplete (GitHub lists at most 3000 files).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const SUMMARY_CONTEXT = "Vercel Deployments – AXXESS TRIaxis powered by Triaxis Ventures";
export const SUMMARY_PENDING_DESCRIPTION = "Required and affected projects deploying";
const PROJECT_STATUS_PREFIX = "Vercel – ";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function readDeploymentRules() {
  const config = JSON.parse(fs.readFileSync(path.join(root, "vercel.json"), "utf8"));
  return config.git?.deploymentEnabled ?? {};
}

// Minimatch-style glob for branch names: `**` matches across `/`, `*` within one segment.
// (A local matcher, so the check also runs on Node 22.0 to 22.4, which lack path.matchesGlob.)
export function globMatches(value, pattern) {
  let source = "";
  for (let i = 0; i < pattern.length; i += 1) {
    const ch = pattern[i];
    if (ch === "*" && pattern[i + 1] === "*") {
      source += ".*";
      i += 1;
    } else if (ch === "*") {
      source += "[^/]*";
    } else if (ch === "?") {
      source += "[^/]";
    } else {
      source += ch.replace(/[.+^${}()|[\]\\]/g, "\\$&");
    }
  }
  return new RegExp(`^${source}$`).test(value);
}

// Vercel's rule: a branch deploys unless it matches a `false` key and no `true` key.
export function deploysOnGit(branch, rules = readDeploymentRules()) {
  if (rules === false) return false;
  const matches = Object.entries(rules).filter(([pattern]) => globMatches(branch, pattern));
  if (matches.length === 0) return true;
  return matches.some(([, enabled]) => enabled === true);
}

// Allowlist, not denylist: under docs/ only documentation and asset types count, so an unknown or
// extensionless file is never "docs". Today docs/ holds .md, .png, .jpg, .txt, .json, .tsv and .pdf.
const DOCS_EXTENSION = /\.(md|txt|png|jpe?g|gif|webp|pdf|csv|tsv|json)$/i;

export function isDocsFile(file) {
  if (file.toLowerCase().endsWith(".md")) return true;
  return file.startsWith("docs/") && DOCS_EXTENSION.test(file);
}

// GitHub's files list gives a rename as one entry; both the old and the new path must be docs.
export function changedPaths(fileEntries) {
  return fileEntries.flatMap((f) => (f.previous_filename ? [f.filename, f.previous_filename] : [f.filename]));
}

/**
 * @param {{branch: string, files: string[], statuses: {context: string, state: string, description?: string}[], rules?: object}} pr
 *   files: every changed path (both sides of a rename); statuses as GitHub lists them (newest first).
 * @returns {{ok: boolean, exception_needed: boolean, problems: string[]}}
 *   ok is true only when every docs-only condition holds, whatever the summary status is.
 */
export function checkDocsPrVercelSkip({ branch, files, statuses, rules }) {
  const problems = [];
  if (!branch.startsWith("docs/")) problems.push(`branch ${branch} is not a docs/** branch`);
  if (deploysOnGit(branch, rules)) problems.push(`branch ${branch} deploys on Git per vercel.json`);
  if (files.length === 0) problems.push("no changed files listed");
  const nonDocs = [...new Set(files.filter((f) => !isDocsFile(f)))];
  if (nonDocs.length > 0) problems.push(`non-docs files changed: ${nonDocs.join(", ")}`);
  const projectStatuses = [...new Set(statuses.filter((s) => s.context.startsWith(PROJECT_STATUS_PREFIX)).map((s) => s.context))];
  if (projectStatuses.length > 0) problems.push(`a Vercel deployment ran: ${projectStatuses.join(", ")}`);
  const otherVercel = [
    ...new Set(
      statuses
        .filter((s) => s.context.startsWith("Vercel") && s.context !== SUMMARY_CONTEXT && !s.context.startsWith(PROJECT_STATUS_PREFIX))
        .map((s) => s.context),
    ),
  ];
  if (otherVercel.length > 0) problems.push(`unknown Vercel status (renamed?), not covered by the exception: ${otherVercel.join(", ")}`);

  const summary = statuses.find((s) => s.context === SUMMARY_CONTEXT);
  const exceptionNeeded = Boolean(summary && summary.state !== "success");
  if (exceptionNeeded && (summary.state !== "pending" || summary.description !== SUMMARY_PENDING_DESCRIPTION)) {
    problems.push(`${SUMMARY_CONTEXT} is ${summary.state} ("${summary.description ?? ""}"), not the known never-ending pending`);
  }
  return { ok: problems.length === 0, exception_needed: exceptionNeeded, problems };
}

const API = "https://api.github.com/repos/axxess-triaxis/AXXESSTRIAXIS";
// GitHub's PR files endpoint lists at most 3000 files; a PR at or over that is never treated as docs-only.
const FILES_LIMIT = 3000;
const MAX_PAGES = 40;

// Reads only whether a Link header has rel="next", without a backtracking regex. The URL in the
// header is never followed: GitHub may point it at /repositories/<id>/ instead of /repos/owner/name/,
// and following a server-supplied URL is the request-forgery path SonarCloud flags (S7044, S8476).
export function hasNextPage(header) {
  for (const part of (header ?? "").split(",")) {
    const params = part.split(";").slice(1).map((p) => p.trim());
    if (params.includes('rel="next"')) return true;
  }
  return false;
}

// Every request URL is built here from the fixed API base, a fixed path and integers only.
export function pageUrl(path, page) {
  if (!Number.isSafeInteger(page) || page < 1) throw new Error(`bad page ${page}`);
  return `${API}${path}${path.includes("?") ? "&" : "?"}page=${page}`;
}

// A commit SHA from the API is used in a path only if it is exactly 40 hex characters.
export function checkedSha(sha) {
  if (typeof sha !== "string" || !/^[0-9a-f]{40}$/.test(sha)) throw new Error("head SHA is not a 40-character hex string");
  return sha;
}

async function getJson(url, token) {
  const headers = { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json", "User-Agent": "docs-pr-vercel-skip" };
  const response = await fetch(url, { headers });
  if (!response.ok) throw new Error(`GET ${url} returned ${response.status}`);
  return { body: await response.json(), more: hasNextPage(response.headers.get("link")) };
}

async function getOne(path, token) {
  return (await getJson(`${API}${path}`, token)).body;
}

async function getAll(path, token) {
  const items = [];
  // 3000 files at 100 a page is 30 pages; stop well past that rather than loop on a bad header.
  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const { body, more } = await getJson(pageUrl(path, page), token);
    if (!Array.isArray(body)) throw new Error(`GET ${path} did not return a list`);
    items.push(...body);
    if (!more || body.length === 0) return items;
  }
  throw new Error(`GET ${path} still had more pages after ${MAX_PAGES}`);
}

// The PR number is the only input, and it only ever becomes a positive integer in a fixed URL.
export function parsePrNumber(argv) {
  const raw = argv.find((a) => /^\d{1,7}$/.test(a));
  const pr = raw === undefined ? Number.NaN : Number.parseInt(raw, 10);
  return Number.isSafeInteger(pr) && pr > 0 ? pr : undefined;
}

async function readPr(pr, token) {
  const info = await getOne(`/pulls/${pr}`, token);
  const fileEntries = await getAll(`/pulls/${pr}/files?per_page=100`, token);
  const statuses = await getAll(`/commits/${checkedSha(info.head.sha)}/statuses?per_page=100`, token);
  // Bind the file list to one head: if the PR moved while it was read, the inventory may be from
  // another revision, so refuse rather than guess.
  const after = await getOne(`/pulls/${pr}`, token);
  if (after.head.sha !== info.head.sha) throw new Error(`head moved from ${info.head.sha} to ${after.head.sha} during the check; run it again`);
  if (fileEntries.length >= FILES_LIMIT || fileEntries.length !== info.changed_files) {
    throw new Error(`file list is incomplete (${fileEntries.length} listed, ${info.changed_files} changed)`);
  }
  return { info, files: changedPaths(fileEntries), statuses };
}

async function main(argv) {
  const pr = parsePrNumber(argv);
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
  if (pr === undefined) {
    console.error("usage: GITHUB_TOKEN=... node scripts/docs-pr-vercel-skip.mjs <pr-number>");
    process.exit(2);
  }
  let read;
  try {
    if (!token) throw new Error("GITHUB_TOKEN (or GH_TOKEN) is not set");
    read = await readPr(pr, token);
  } catch (error) {
    // Fail closed: without the PR's real files and statuses the exception never applies.
    console.log(JSON.stringify({ pr, ok: false, problems: [`could not read the PR from GitHub: ${error.message}`] }));
    process.exit(1);
  }
  const { info, files, statuses } = read;
  const result = checkDocsPrVercelSkip({ branch: info.head.ref, files, statuses });
  console.log(JSON.stringify({ pr, head: info.head.sha, branch: info.head.ref, ...result }));
  process.exit(result.ok ? 0 : 1);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main(process.argv.slice(2));
