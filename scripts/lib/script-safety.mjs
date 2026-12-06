// Shared guards for repository scripts. Each one answers a finding class from CodeQL or SonarCloud
// (see the PR that added this file): log injection, indirect command injection through git
// arguments, client-side request forgery / API traversal, and GITHUB_OUTPUT injection.
import { execFileSync } from "node:child_process";
import { accessSync, constants, statSync } from "node:fs";
import { delimiter, isAbsolute, join } from "node:path";

const LINE_BREAKS = /[\r\n\u2028\u2029]/g;
const CONTROL_CHARS = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f]/g;

/**
 * Makes a value safe to put on one log line: CR, LF and Unicode line separators become spaces,
 * other control characters (including ANSI escape introducers) become spaces too, and very long
 * values are cut. Use it on anything that came from the network, a file, argv or the environment.
 */
export function safeLogText(value, maxLength = 2000) {
  const text = String(value).replaceAll(LINE_BREAKS, " ").replaceAll(CONTROL_CHARS, " ");
  return text.length > maxLength ? `${text.slice(0, maxLength)}…` : text;
}

/** console.log for untrusted text: every argument goes through safeLogText. */
export function logSafe(...parts) {
  console.log(parts.map((part) => safeLogText(part)).join(" "));
}

/** console.error for untrusted text: every argument goes through safeLogText. */
export function errorSafe(...parts) {
  console.error(parts.map((part) => safeLogText(part)).join(" "));
}

// Characters git check-ref-format never allows in a ref name (besides control characters).
const GIT_REF_FORBIDDEN = new Set([" ", "~", "^", ":", "?", "*", "[", "\\"]);

/** True when `name` follows the git check-ref-format rules for a branch name. */
function isValidGitRefName(name) {
  if (name.length === 0 || name.length > 200 || name === "@") return false;
  for (const char of name) {
    const code = char.codePointAt(0);
    if (code < 0x20 || code === 0x7f || GIT_REF_FORBIDDEN.has(char)) return false;
  }
  if (name.includes("..") || name.includes("@{") || name.endsWith(".")) return false;
  return name.split("/").every((part) => part !== "" && !part.startsWith(".") && !part.endsWith(".lock"));
}

/**
 * Accepts a branch, remote or ref name that git itself accepts (the check-ref-format rules) and
 * that cannot be read as an option (no leading "-"). Commands run through execFile with argument
 * arrays, so shell characters such as ";" or "$" in a valid name are harmless. Throws otherwise.
 */
export function assertSafeGitRef(value, label = "ref") {
  const name = String(value ?? "");
  if (name.startsWith("-") || !isValidGitRefName(name)) {
    throw new Error(`Refusing unsafe git ${label}: ${JSON.stringify(safeLogText(name, 80))}`);
  }
  return name;
}

/**
 * Finds `name` on PATH and returns its absolute path, looking only in absolute PATH directories.
 * A relative entry such as "." or "bin" would resolve against whatever directory the script runs
 * in, which lets a file planted there run instead of the real tool (Sonar S4036). On Windows the
 * PATHEXT extensions are tried except .cmd and .bat: execFile cannot start a batch launcher without a
 * shell (EINVAL), so the search goes on to a native executable. Elsewhere a file without execute
 * permission is skipped. Throws if no absolute directory has the tool.
 */
const BATCH_EXTENSIONS = new Set([".cmd", ".bat"]);

export function resolveExecutable(name, env = process.env) {
  const extensions = process.platform === "win32"
    ? (env.PATHEXT ?? ".EXE;.CMD;.BAT").split(";").map((ext) => ext.toLowerCase()).filter((ext) => ext && !BATCH_EXTENSIONS.has(ext))
    : [""];
  for (const dir of (env.PATH ?? env.Path ?? "").split(delimiter)) {
    if (!dir || !isAbsolute(dir)) continue;
    for (const ext of extensions) {
      const candidate = join(dir, `${name}${ext}`);
      try {
        if (!statSync(candidate).isFile()) continue;
        if (process.platform !== "win32") accessSync(candidate, constants.X_OK);
        return candidate;
      } catch {
        // not in this directory, or not executable
      }
    }
  }
  throw new Error(`${name} not found in an absolute PATH directory (batch launchers such as ${name}.cmd are not run).`);
}

let gitPath;

/** Runs git (resolved by resolveExecutable) with an argument array, no shell; returns trimmed stdout. */
export function runGit(args, options = {}) {
  gitPath ??= resolveExecutable("git");
  const output = execFileSync(gitPath, args, { encoding: "utf8", ...options });
  return typeof output === "string" ? output.trim() : "";
}

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

/**
 * Parses `raw` and returns the URL only if it is https on an allowed host (exact name or a
 * ".suffix"), or http/https on a local development host when `allowLocalhost` is set. Rejects
 * embedded credentials. Throws otherwise.
 */
export function assertAllowedHttpUrl(raw, { hosts = [], hostSuffixes = [], allowLocalhost = false } = {}) {
  let url;
  try {
    url = new URL(String(raw));
  } catch {
    throw new Error("Refusing a value that is not a URL.");
  }
  if (url.username || url.password) throw new Error("Refusing a URL with embedded credentials.");
  const host = url.hostname.toLowerCase();
  const local = allowLocalhost && LOCAL_HOSTS.has(host);
  const allowedHost = hosts.includes(host) || hostSuffixes.some((suffix) => host.endsWith(suffix) && host.length > suffix.length);
  if (local && (url.protocol === "http:" || url.protocol === "https:")) return url;
  if (allowedHost && url.protocol === "https:") return url;
  throw new Error(`Refusing request to a host that is not allowed: ${safeLogText(host, 120)}`);
}

const SAFE_ID = /^[A-Za-z0-9_-]{1,128}$/;

/** Accepts a record id (UUID, number, slug) that is safe inside a URL path or a PostgREST filter. */
export function assertSafeId(value, label = "id") {
  const id = String(value ?? "");
  if (!SAFE_ID.test(id)) throw new Error(`Refusing unsafe ${label}: ${JSON.stringify(safeLogText(id, 80))}`);
  return id;
}

const OUTPUT_KEY = /^[a-z][a-z0-9_]{0,63}$/;
const OUTPUT_VALUE = /^[A-Za-z0-9._:/@+-]{0,200}$/;

/**
 * One `key=value` line for $GITHUB_OUTPUT. Throws on a key or value that could start a second
 * output (a newline) or a heredoc delimiter, instead of silently writing it.
 */
export function githubOutputLine(key, value) {
  const text = String(value ?? "");
  if (!OUTPUT_KEY.test(key) || !OUTPUT_VALUE.test(text)) {
    throw new Error(`Refusing GITHUB_OUTPUT entry ${JSON.stringify(safeLogText(key, 64))}.`);
  }
  return `${key}=${text}\n`;
}
