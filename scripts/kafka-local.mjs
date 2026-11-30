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
import { createReadStream, createWriteStream, existsSync, mkdirSync, openSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { connect } from "node:net";
import { basename, join } from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import {
  BINARY_TARBALL,
  BROKER_PORT,
  KAFKA_VERSION,
  defaultTarball,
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
// Windows' own bsdtar. GNU tar (first on PATH under Git Bash) reads "C:\..." as a remote host:path.
const TAR = isWin ? join(process.env.SystemRoot ?? "C:\\Windows", "System32", "tar.exe") : "tar";
const paths = layout(kafkaHome());
// See javaArgs() in kafka-local-lib.mjs. Override with KAFKA_LOCAL_SOCKET_TMP (a short path with no spaces).
// Must be short: Windows caps Unix socket paths near 108 characters and Java adds a long file name, so a
// folder under %LOCALAPPDATA% (long, with spaces) failed here while C:/kafka-tmp worked.
const socketTmp = isWin ? (process.env.KAFKA_LOCAL_SOCKET_TMP ?? join(process.env.SystemDrive ?? "C:", "\\", "kafka-tmp")) : null;

function fail(message) {
  console.error(`kafka-local: ${message}`);
  process.exit(1);
}

function run(cmd, args, opts = {}) {
  const res = spawnSync(cmd, args, { stdio: "inherit", ...opts });
  if (res.error) fail(`${cmd} could not start: ${res.error.message}`);
  if (res.status !== 0) fail(`${cmd} ${args.join(" ")} exited with ${res.status}`);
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

/** Stops the install unless the file's SHA-512 matches the one Apache publishes for that release file. */
async function verifySha512(file) {
  const [{ url, hex: expected }, actual] = await Promise.all([officialSha512(basename(file)), sha512(file)]);
  if (expected !== actual) fail(`SHA-512 mismatch for ${file}\n  expected ${expected} (${url})\n  actual   ${actual}`);
  console.log(`SHA-512 verified against ${url}`);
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

function isEmptyDir(dir) {
  return !existsSync(dir) || readdirSync(dir).length === 0;
}

function unpackDist(tarball) {
  mkdirSync(paths.dist, { recursive: true });
  run(TAR, ["-xzf", tarball, "-C", paths.dist, "--strip-components=1"]);
  console.log(`Kafka ${KAFKA_VERSION} installed at ${paths.dist}`);
}

async function install({ tarball, fromSource }) {
  if (existsSync(join(paths.dist, "libs"))) {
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
  await verifySha512(file);
  unpackDist(file);
}

async function installFromSource(tarball) {
  if (!existsSync(tarball)) fail(`source tarball not found: ${tarball} (pass --tarball <path>)`);
  await verifySha512(tarball);

  if (isEmptyDir(paths.src)) {
    mkdirSync(paths.src, { recursive: true });
    run(TAR, ["-xzf", tarball, "-C", paths.src, "--strip-components=1"]);
  }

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

  unpackDist(paths.builtTarball);
}

function requireDist() {
  if (!existsSync(join(paths.dist, "libs"))) fail("Kafka is not installed. Run: pnpm run kafka:install");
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

function readPid() {
  if (!existsSync(paths.pidFile)) return null;
  const pid = Number(readFileSync(paths.pidFile, "utf8").trim());
  return Number.isInteger(pid) && pid > 0 ? pid : null;
}

function alive(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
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

async function start() {
  requireDist();
  const pid = readPid();
  if (pid && alive(pid)) {
    console.log(`Kafka already running (pid ${pid}) on localhost:${BROKER_PORT}`);
    return;
  }
  if (await portOpen(BROKER_PORT)) fail(`port ${BROKER_PORT} is already in use by another process`);

  mkdirSync(paths.logs, { recursive: true });
  if (socketTmp) mkdirSync(socketTmp, { recursive: true });
  mkdirSync(paths.data, { recursive: true });
  writeFileSync(paths.config, serverProperties({ dataDir: paths.data }));

  if (!existsSync(join(paths.data, "meta.properties"))) {
    const uuid = spawnSync("java", toolArgs("kafka-storage", ["random-uuid"]), { encoding: "utf8" });
    const clusterId = uuid.stdout?.trim().split(/\r?\n/).pop();
    if (uuid.status !== 0 || !clusterId) fail(`kafka-storage random-uuid failed: ${uuid.stderr}`);
    run("java", toolArgs("kafka-storage", ["format", "--standalone", "-t", clusterId, "-c", paths.config]));
  }

  const out = openSync(paths.logFile, "a");
  const child = spawn(
    "java",
    javaArgs({ dist: paths.dist, logsDir: paths.logs, log4jConfig: "log4j2.yaml", mainClass: "kafka.Kafka", args: [paths.config], heap: "512m", socketTmp }),
    { detached: true, stdio: ["ignore", out, out], windowsHide: true },
  );
  child.unref();
  writeFileSync(paths.pidFile, String(child.pid));

  for (let i = 0; i < 180; i += 1) {
    if (await portOpen(BROKER_PORT)) {
      console.log(`Kafka ${KAFKA_VERSION} running (pid ${child.pid}) on localhost:${BROKER_PORT}. Logs: ${paths.logFile}`);
      return;
    }
    if (!alive(child.pid)) break;
    await new Promise((r) => setTimeout(r, 1000));
  }
  fail(`broker did not open port ${BROKER_PORT}; see ${paths.logFile}`);
}

async function stop() {
  const pid = readPid();
  if (!pid || !alive(pid)) {
    console.log("Kafka is not running");
    rmSync(paths.pidFile, { force: true });
    return;
  }
  if (isWin) spawnSync("taskkill", ["/PID", String(pid), "/T", "/F"], { stdio: "ignore" });
  else process.kill(pid, "SIGTERM");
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
  const pid = readPid();
  const running = Boolean(pid && alive(pid));
  const listening = await portOpen(BROKER_PORT);
  console.log(`installed: ${existsSync(join(paths.dist, "libs")) ? paths.dist : "no"}`);
  console.log(`process:   ${running ? `running (pid ${pid})` : "stopped"}`);
  console.log(`port ${BROKER_PORT}: ${listening ? "open" : "closed"}`);
  process.exitCode = running && listening ? 0 : 3;
}

function cli([tool, ...args]) {
  requireDist();
  mkdirSync(paths.logs, { recursive: true });
  if (socketTmp) mkdirSync(socketTmp, { recursive: true });
  const res = spawnSync("java", toolArgs(tool, args), { stdio: "inherit" });
  process.exitCode = res.status ?? 1;
}

let parsed;
try {
  parsed = parseArgs(process.argv.slice(2));
} catch (error) {
  fail(error.message);
}

const handlers = { install: () => install(parsed), start, stop, status, cli: () => cli(parsed.rest) };
await handlers[parsed.command]();
