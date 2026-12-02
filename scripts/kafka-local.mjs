#!/usr/bin/env node
// Local single-node Kafka (KRaft) for development, from Apache's release files (SHA-512 checked).
// Everything lives outside the repository, under kafkaHome() (see docs/KAFKA_LOCAL.md).
//
//   pnpm run kafka:install                       prebuilt kafka_2.13-4.4.0.tgz (downloaded if needed)
//   pnpm run kafka:install -- --tarball <path>   a local tarball; a *-src.tgz is built from source
//   pnpm run kafka:install -- --from-source      build ~/Downloads/kafka-4.4.0-src.tgz (needs ~4 GB free RAM)
//   pnpm run kafka:start | kafka:stop | kafka:status
//   pnpm run kafka:cli -- <tool> [args]     e.g. kafka-topics --list --bootstrap-server localhost:9092
import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { closeSync, createReadStream, createWriteStream, existsSync, mkdirSync, openSync, readFileSync, renameSync, rmSync, writeFileSync, writeSync } from "node:fs";
import { connect } from "node:net";
import { basename, join } from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import {
  BINARY_TARBALL,
  BROKER_PORT,
  checkBinaryTarball,
  classifyPid,
  COMPLETE_MARKER,
  KAFKA_VERSION,
  defaultTarball,
  findJava,
  javaArgs,
  kafkaHome,
  layout,
  mainClassFromScript,
  parseArgs,
  parseSha512File,
  releaseUrls,
  serverProperties,
} from "./kafka-local-lib.mjs";

const isWin = process.platform === "win32";
// System tools by absolute path, never looked up through PATH.
const SYS32 = join(process.env.SystemRoot ?? "C:\\Windows", "System32");
// Windows' own bsdtar. GNU tar (first on PATH under Git Bash) reads "C:\..." as a remote host:path.
const TAR = isWin ? join(SYS32, "tar.exe") : "/usr/bin/tar";
const TASKKILL = join(SYS32, "taskkill.exe");
const POWERSHELL = join(SYS32, "WindowsPowerShell", "v1.0", "powershell.exe");
const PS = "/bin/ps";
const paths = layout(kafkaHome());
// See javaArgs() in kafka-local-lib.mjs. Override with KAFKA_LOCAL_SOCKET_TMP (a short path with no spaces).
// Must be short: Windows caps Unix socket paths near 108 characters and Java adds a long file name, so a
// folder under %LOCALAPPDATA% (long, with spaces) failed here while C:/kafka-tmp worked.
const socketTmp = isWin ? (process.env.KAFKA_LOCAL_SOCKET_TMP ?? join(process.env.SystemDrive ?? "C:", "\\", "kafka-tmp")) : null;

class KafkaLocalError extends Error {}

/**
 * Stops the command with a message and exit code 1. It throws (caught once at the bottom) rather than
 * calling process.exit(): exiting while a finished fetch() is still closing its sockets crashed Node on
 * Windows ("Assertion failed: !(handle->flags & UV_HANDLE_CLOSING)", 0xC0000409, seen 2026-11-30).
 */
function fail(message) {
  throw new KafkaLocalError(message);
}

function run(cmd, args, opts = {}) {
  const res = spawnSync(cmd, args, { stdio: "inherit", ...opts });
  if (res.error) fail(`${cmd} could not start: ${res.error.message}`);
  if (res.status !== 0) fail(`${cmd} ${args.join(" ")} exited with ${res.status}`);
}

let javaPath;
function java() {
  javaPath ??= findJava({ exists: existsSync, join });
  if (!javaPath) fail("java not found. Install Java 17 or later and set JAVA_HOME or add it to PATH.");
  return javaPath;
}

function sha512(file) {
  return new Promise((resolve, reject) => {
    const hash = createHash("sha512");
    createReadStream(file)
      .on("data", (c) => hash.update(c))
      .on("error", reject)
      .on("end", () => resolve(hash.digest("hex").toUpperCase()));
  });
}

async function officialSha512(fileName) {
  const urls = releaseUrls(`${fileName}.sha512`);
  for (const url of urls) {
    try {
      const res = await fetch(url);
      if (res.ok) return { url, hex: parseSha512File(await res.text()) };
    } catch {
      // try the next mirror
    }
  }
  fail(`could not fetch the official checksum from ${urls.join(" or ")}`);
}

/** True when the file's SHA-512 matches the one Apache publishes for that release file. */
async function sha512Matches(file) {
  const [{ url, hex: expected }, actual] = await Promise.all([officialSha512(basename(file)), sha512(file)]);
  if (expected !== actual) {
    console.error(`kafka-local: SHA-512 mismatch for ${file}\n  expected ${expected} (${url})\n  actual   ${actual}`);
    return false;
  }
  console.log(`SHA-512 verified against ${url}`);
  return true;
}

async function download(fileName, dest) {
  mkdirSync(paths.download, { recursive: true });
  for (const url of releaseUrls(fileName)) {
    try {
      const res = await fetch(url);
      if (!res.ok || !res.body) continue;
      console.log(`Downloading ${url}`);
      await pipeline(Readable.fromWeb(res.body), createWriteStream(`${dest}.part`));
      renameSync(`${dest}.part`, dest);
      return;
    } catch {
      rmSync(`${dest}.part`, { force: true });
    }
  }
  fail(`could not download ${fileName} from ${releaseUrls(fileName).join(" or ")}`);
}

const isComplete = (dir) => existsSync(join(dir, COMPLETE_MARKER));

/**
 * Unpacks into <dir>.tmp, marks it complete, then renames it to <dir>. An interrupted unpack
 * leaves only the .tmp folder (cleared on the next try), never a half-filled <dir>.
 */
function unpackInto(tarball, dir) {
  const tmp = `${dir}.tmp`;
  rmSync(tmp, { recursive: true, force: true });
  mkdirSync(tmp, { recursive: true });
  run(TAR, ["-xzf", tarball, "-C", tmp, "--strip-components=1"]);
  writeFileSync(join(tmp, COMPLETE_MARKER), `${new Date().toISOString()} ${basename(tarball)}\n`);
  rmSync(dir, { recursive: true, force: true });
  renameSync(tmp, dir);
}

async function install({ tarball, fromSource }) {
  // Checked before anything else, so a wrong --tarball is reported even when Kafka is already installed.
  if (tarball && !fromSource) {
    const refused = checkBinaryTarball(tarball);
    if (refused) fail(refused);
  }
  if (isComplete(paths.dist)) {
    console.log(`Kafka ${KAFKA_VERSION} already installed at ${paths.dist}`);
    return;
  }
  if (fromSource) return installFromSource(tarball ?? defaultTarball());

  // Default: Apache's prebuilt binary release. The source build needs a 4 GB build heap.
  const file = tarball ?? join(paths.download, BINARY_TARBALL);
  if (!existsSync(file)) {
    if (tarball) fail(`tarball not found: ${tarball}`);
    await download(BINARY_TARBALL, file);
  }
  if (!(await sha512Matches(file))) {
    // Our own cached download is removed so the next run fetches a fresh copy; a --tarball you passed is never deleted.
    if (!tarball) {
      rmSync(file, { force: true });
      fail(`deleted the bad download ${file}; run kafka:install again to fetch a fresh copy`);
    }
    fail("the tarball does not match Apache's checksum; use an official copy");
  }
  unpackInto(file, paths.dist);
  console.log(`Kafka ${KAFKA_VERSION} installed at ${paths.dist}`);
}

async function installFromSource(tarball) {
  if (!existsSync(tarball)) fail(`source tarball not found: ${tarball} (pass --tarball <path>)`);
  if (!(await sha512Matches(tarball))) fail("the source tarball does not match Apache's checksum; use an official copy");

  // A source tree only counts once fully unpacked from the verified tarball; build output inside it is reused.
  if (!isComplete(paths.src)) unpackInto(tarball, paths.src);

  if (!existsSync(paths.builtTarball)) {
    // gradlew is a POSIX script (it fetches its own pinned wrapper jar); on Windows run it with Git Bash.
    // The Gradle client and its daemon both need the short socket folder on Windows. Kafka's own
    // gradle.properties asks for a 4 GB daemon heap; the build fails without that much free memory.
    // If the wrapper's Gradle download times out, see docs/KAFKA_LOCAL.md.
    const env = { ...process.env };
    const gradleArgs = ["./gradlew", "--no-daemon", "releaseTarGz", "-x", "test"];
    if (socketTmp) {
      mkdirSync(socketTmp, { recursive: true });
      const flag = `-Djdk.net.unixdomain.tmpdir=${socketTmp.replace(/\\/g, "/")}`;
      env.JAVA_TOOL_OPTIONS = `${env.JAVA_TOOL_OPTIONS ?? ""} ${flag}`.trim();
      gradleArgs.push(`-Dorg.gradle.jvmargs=-Xmx4g -Xss4m -XX:+UseParallelGC ${flag}`);
    }
    console.log("Building Kafka from source (several minutes on first run; needs about 4 GB of free memory)...");
    run("bash", gradleArgs, { cwd: paths.src, env });
  }

  unpackInto(paths.builtTarball, paths.dist);
  console.log(`Kafka ${KAFKA_VERSION} installed at ${paths.dist}`);
}

function requireDist() {
  if (!isComplete(paths.dist)) fail("Kafka is not installed (or the install was interrupted). Run: pnpm run kafka:install");
}

function mainClass(tool) {
  const script = join(paths.dist, "bin", `${tool.replace(/\.sh$/, "")}.sh`);
  if (!existsSync(script)) fail(`unknown Kafka tool: ${tool}`);
  const cls = mainClassFromScript(readFileSync(script, "utf8"));
  if (!cls) fail(`could not read the main class from ${script}`);
  return cls;
}

function toolArgs(tool, args) {
  return javaArgs({ dist: paths.dist, logsDir: paths.logs, log4jConfig: "tools-log4j2.yaml", mainClass: mainClass(tool), args, heap: "256m", socketTmp });
}

function alive(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

function processCommandLine(pid) {
  const res = isWin
    ? spawnSync(POWERSHELL, ["-NoProfile", "-NonInteractive", "-Command", `(Get-CimInstance Win32_Process -Filter "ProcessId=${pid}").CommandLine`], { encoding: "utf8" })
    : spawnSync(PS, ["-o", "args=", "-p", String(pid)], { encoding: "utf8" });
  // null = the lookup itself failed (ps or PowerShell missing or blocked): that says nothing about the process.
  return !res.error && res.status === 0 ? res.stdout.trim() : null;
}

/**
 * The broker's PID, or null. kafka.pid can outlive the broker (crash, reboot) and its PID be reused by
 * another program, so a PID counts only if that process is our kafka.Kafka with our config. A stale
 * file is removed, and nothing is ever signalled on its say-so.
 */
function brokerPid() {
  if (!existsSync(paths.pidFile)) return null;
  const pid = Number(readFileSync(paths.pidFile, "utf8").trim());
  const valid = Number.isInteger(pid) && pid > 0;
  const isAlive = valid && alive(pid);
  const kind = classifyPid({ alive: isAlive, commandLine: isAlive ? processCommandLine(pid) : null, configPath: paths.config });
  if (kind === "ours") return pid;
  if (kind === "unknown") fail(`could not read the command line of pid ${pid} to check it is Kafka; ${paths.pidFile} kept`);
  rmSync(paths.pidFile, { force: true });
  return null;
}

function portOpen(port, timeoutMs = 1000) {
  return new Promise((resolve) => {
    const socket = connect({ host: "127.0.0.1", port });
    const done = (ok) => {
      socket.destroy();
      resolve(ok);
    };
    socket.setTimeout(timeoutMs, () => done(false));
    socket.once("connect", () => done(true));
    socket.once("error", () => done(false));
  });
}

/**
 * Succeeds only once port 9092 is open while the recorded PID is verified as our broker ("ours").
 * Fails if the process exits, turns out not to be ours, cannot be verified, or 3 minutes pass.
 */
async function waitReady(pid) {
  for (let i = 0; i < 180; i += 1) {
    if (!alive(pid)) break;
    if (await portOpen(BROKER_PORT)) {
      const kind = classifyPid({ alive: alive(pid), commandLine: processCommandLine(pid), configPath: paths.config });
      if (kind === "ours") {
        console.log(`Kafka ${KAFKA_VERSION} running (pid ${pid}) on localhost:${BROKER_PORT}. Logs: ${paths.logFile}`);
        return;
      }
      // Never report a listener as our broker without verifying the process; kafka.pid is kept for a retry.
      if (kind === "unknown") fail(`port ${BROKER_PORT} is open but the command line of pid ${pid} could not be read to check it is Kafka; ${paths.pidFile} kept`);
      fail(`port ${BROKER_PORT} is open but pid ${pid} is not this broker; see ${paths.logFile}`);
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  fail(`broker did not open port ${BROKER_PORT}; see ${paths.logFile}`);
}

/**
 * One start at a time: two concurrent starts could both see no broker and launch two. The lock is
 * created atomically ("wx") with our PID inside, and only its creator removes it. A lock left by an
 * interrupted start is never deleted automatically: deciding it is stale and deleting it are two
 * steps, and another start could take the lock in between, so the user is told to remove it instead.
 */
function withStartLock(fn) {
  const lock = join(paths.run, "start.lock");
  mkdirSync(paths.run, { recursive: true });
  let fd;
  try {
    fd = openSync(lock, "wx");
  } catch (error) {
    if (error.code !== "EEXIST") throw error;
    // The lock is not read or checked here: any step between finding it and acting on it would race.
    fail(`${lock} exists: another kafka:start is running, or an earlier one did not finish. Wait for a running one; if none is running, delete that file and run kafka:start again`);
  }
  writeSync(fd, String(process.pid));
  closeSync(fd);
  const release = () => rmSync(lock, { force: true });
  // Ctrl+C during the wait would skip finally(); the owner removes its own lock, which is race-free.
  const onSignal = () => {
    release();
    process.exit(130);
  };
  process.once("SIGINT", onSignal);
  process.once("SIGTERM", onSignal);
  return Promise.resolve()
    .then(fn)
    .finally(() => {
      process.off("SIGINT", onSignal);
      process.off("SIGTERM", onSignal);
      release();
    });
}

async function start() {
  requireDist();
  const existing = brokerPid();
  if (existing) {
    // Already started (maybe by an earlier start that timed out): report ready only once it listens.
    await waitReady(existing);
    return;
  }
  if (await portOpen(BROKER_PORT)) fail(`port ${BROKER_PORT} is already in use by another process`);

  mkdirSync(paths.logs, { recursive: true });
  if (socketTmp) mkdirSync(socketTmp, { recursive: true });
  mkdirSync(paths.data, { recursive: true });
  writeFileSync(paths.config, serverProperties({ dataDir: paths.data }));

  if (!existsSync(join(paths.data, "meta.properties"))) {
    const uuid = spawnSync(java(), toolArgs("kafka-storage", ["random-uuid"]), { encoding: "utf8" });
    const clusterId = uuid.stdout?.trim().split(/\r?\n/).pop();
    if (uuid.status !== 0 || !clusterId) fail(`kafka-storage random-uuid failed: ${uuid.error?.message ?? uuid.stderr}`);
    run(java(), toolArgs("kafka-storage", ["format", "--standalone", "-t", clusterId, "-c", paths.config]));
  }

  const out = openSync(paths.logFile, "a");
  const child = spawn(
    java(),
    javaArgs({ dist: paths.dist, logsDir: paths.logs, log4jConfig: "log4j2.yaml", mainClass: "kafka.Kafka", args: [paths.config], heap: "512m", socketTmp }),
    { detached: true, stdio: ["ignore", out, out], windowsHide: true },
  );
  let spawnError = null;
  child.once("error", (error) => {
    spawnError = error;
  });
  if (!child.pid) {
    await new Promise((r) => setTimeout(r, 100)); // lets the "error" event report why
    fail(`could not start the broker process: ${spawnError?.message ?? "no process id"}`);
  }
  child.unref();
  writeFileSync(paths.pidFile, String(child.pid));
  await waitReady(child.pid);
}

async function stop() {
  const pid = brokerPid();
  if (!pid) {
    console.log("Kafka is not running");
    return;
  }
  if (isWin) spawnSync(TASKKILL, ["/PID", String(pid), "/T", "/F"], { stdio: "ignore" });
  else {
    try {
      process.kill(pid, "SIGTERM");
    } catch (error) {
      if (error.code !== "ESRCH") throw error; // exited on its own since brokerPid() checked it
    }
  }
  for (let i = 0; i < 30 && alive(pid); i += 1) await new Promise((r) => setTimeout(r, 1000));
  if (alive(pid)) fail(`pid ${pid} did not stop`);
  rmSync(paths.pidFile, { force: true });
  // Windows can keep the listener open for a moment after the process exits; wait so a status
  // right after stop is accurate (seen 2026-11-30: process stopped, port 9092 still open).
  for (let i = 0; i < 15 && (await portOpen(BROKER_PORT)); i += 1) await new Promise((r) => setTimeout(r, 1000));
  if (await portOpen(BROKER_PORT)) console.warn(`kafka-local: pid ${pid} stopped but port ${BROKER_PORT} is still open`);
  console.log(`Kafka stopped (pid ${pid})`);
}

async function status() {
  const pid = brokerPid();
  const listening = await portOpen(BROKER_PORT);
  console.log(`installed: ${isComplete(paths.dist) ? paths.dist : "no"}`);
  console.log(`process:   ${pid ? `running (pid ${pid})` : "stopped"}`);
  console.log(`port ${BROKER_PORT}: ${listening ? "open" : "closed"}`);
  process.exitCode = pid && listening ? 0 : 3;
}

function cli([tool, ...args]) {
  requireDist();
  mkdirSync(paths.logs, { recursive: true });
  if (socketTmp) mkdirSync(socketTmp, { recursive: true });
  const res = spawnSync(java(), toolArgs(tool, args), { stdio: "inherit" });
  if (res.error) fail(`could not start java: ${res.error.message}`);
  process.exitCode = res.status ?? 1;
}

try {
  let parsed;
  try {
    parsed = parseArgs(process.argv.slice(2));
  } catch (error) {
    fail(error.message);
  }
  const handlers = { install: () => install(parsed), start: () => withStartLock(start), stop, status, cli: () => cli(parsed.rest) };
  await handlers[parsed.command]();
} catch (error) {
  if (!(error instanceof KafkaLocalError)) throw error;
  console.error(`kafka-local: ${error.message}`);
  process.exitCode = 1;
}
