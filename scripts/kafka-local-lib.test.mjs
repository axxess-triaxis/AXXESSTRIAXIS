import { describe, expect, it } from "vitest";
import {
  BINARY_TARBALL,
  KAFKA_VERSION,
  checkBinaryTarball,
  classifyPid,
  findJava,
  isBrokerCommandLine,
  isSourceTarball,
  javaArgs,
  kafkaHome,
  layout,
  mainClassFromScript,
  parseArgs,
  parseSha512File,
  releaseUrls,
  serverProperties,
} from "./kafka-local-lib.mjs";

const HEX = "94E118D8E129017F25EB923F7F5E720368FAD489BD6BB4EF57427F1AE61273356812C8C7AE0F36B013CB50855CA5B2BD2FC54DE917B1C94051D4C709C6EACAC7";

describe("kafka-local helpers", () => {
  it("keeps Kafka outside the repo, under LOCALAPPDATA or ~/.local/share", () => {
    expect(kafkaHome({ LOCALAPPDATA: "C:\\Users\\me\\AppData\\Local" }, "C:\\Users\\me")).toMatch(/axxess[\\/]kafka[\\/]4\.4\.0$/);
    expect(kafkaHome({}, "/home/me")).toMatch(/^[\\/]home[\\/]me[\\/]\.local[\\/]share[\\/]axxess[\\/]kafka[\\/]4\.4\.0$/);
    expect(kafkaHome({ KAFKA_LOCAL_HOME: "/opt/k" }, "/home/me")).toBe("/opt/k");
  });

  it("lays out src, dist, data and run directories under one base", () => {
    const l = layout("/base");
    expect(l.dist).toMatch(/base[\\/]dist$/);
    expect(l.pidFile).toMatch(/run[\\/]kafka\.pid$/);
    expect(l.builtTarball.endsWith(`kafka_2.13-${KAFKA_VERSION}.tgz`)).toBe(true);
  });

  it("trusts a PID only when its command line is our kafka.Kafka with our config", () => {
    const cfg = "C:\\Users\\me\\AppData\\Local\\axxess\\kafka\\4.4.0\\run\\server.properties";
    const ours = `"C:\\Program Files\\Java\\bin\\java.exe" -Xmx512m -cp C:/k/libs/* kafka.Kafka ${cfg}`;
    expect(isBrokerCommandLine(ours, cfg, "win32")).toBe(true);
    // Windows paths compare case-insensitively and with either slash.
    expect(isBrokerCommandLine(ours.replace(/\\/g, "/").toUpperCase().replace("KAFKA.KAFKA", "kafka.Kafka"), cfg, "win32")).toBe(true);
    // A reused PID: some other program.
    expect(isBrokerCommandLine('"C:\\Program Files\\Editor\\editor.exe" --new-window', cfg, "win32")).toBe(false);
    // Another Kafka broker with a different config is not ours either.
    expect(isBrokerCommandLine("java -cp libs/* kafka.Kafka C:\\other\\server.properties", cfg, "win32")).toBe(false);
    // Kafka tools mention kafka.Kafka only as part of a longer class name.
    expect(isBrokerCommandLine(`java kafka.KafkaTool ${cfg}`, cfg, "win32")).toBe(false);
    expect(isBrokerCommandLine("", cfg)).toBe(false);
    // The config must be the whole argument: a longer path that starts or ends with ours is not ours.
    expect(isBrokerCommandLine(`java kafka.Kafka ${cfg}.backup`, cfg, "win32")).toBe(false);
    expect(isBrokerCommandLine(`java kafka.Kafka X${cfg}`, cfg, "win32")).toBe(false);
    expect(isBrokerCommandLine(`java kafka.Kafka "${cfg}"`, cfg, "win32")).toBe(true);
    expect(isBrokerCommandLine("/usr/bin/java -cp /k/libs/* kafka.Kafka /home/me/run/server.properties", "/home/me/run/server.properties", "linux")).toBe(true);
  });

  it("classifies a recorded PID: ours, stale, or unknown when the lookup itself failed", () => {
    const cfg = "/home/me/run/server.properties";
    const ours = `/usr/bin/java -cp /k/libs/* kafka.Kafka ${cfg}`;
    expect(classifyPid({ alive: true, commandLine: ours, configPath: cfg, platform: "linux" })).toBe("ours");
    expect(classifyPid({ alive: true, commandLine: "/usr/bin/vim notes.txt", configPath: cfg, platform: "linux" })).toBe("stale");
    expect(classifyPid({ alive: false, commandLine: null, configPath: cfg, platform: "linux" })).toBe("stale");
    // ps or PowerShell missing or failing says nothing about the process: keep kafka.pid.
    expect(classifyPid({ alive: true, commandLine: null, configPath: cfg, platform: "linux" })).toBe("unknown");
  });

  it("accepts only the pinned binary release as --tarball", () => {
    expect(checkBinaryTarball(`C:\\Users\\me\\Downloads\\${BINARY_TARBALL}`)).toBe(null);
    expect(checkBinaryTarball(`/tmp/${BINARY_TARBALL}`)).toBe(null);
    expect(checkBinaryTarball("/tmp/kafka_2.13-4.3.0.tgz")).toContain(`expected ${BINARY_TARBALL},`);
  });

  it("finds java by absolute path: JAVA_HOME first, then absolute PATH entries only", () => {
    const join = (...p) => p.join("/");
    const has = (set) => (p) => set.has(p);
    expect(findJava({ env: { JAVA_HOME: "/jdk", PATH: "/usr/bin" }, platform: "linux", exists: has(new Set(["/jdk/bin/java", "/usr/bin/java"])), join })).toBe("/jdk/bin/java");
    expect(findJava({ env: { PATH: "/usr/bin:/opt/bin" }, platform: "linux", exists: has(new Set(["/opt/bin/java"])), join })).toBe("/opt/bin/java");
    // Relative and empty PATH entries are skipped, so a java.exe in the working directory never runs.
    expect(findJava({ env: { Path: ".;;bin;C:\\jdk\\bin" }, platform: "win32", exists: has(new Set([".\\java.exe", "./java.exe", "bin/java.exe", "C:\\jdk\\bin/java.exe"])), join })).toBe("C:\\jdk\\bin/java.exe");
    expect(findJava({ env: { PATH: "/usr/bin" }, platform: "linux", exists: () => false, join })).toBe(null);
    // A relative JAVA_HOME is skipped too, so ./bin/java in the working tree never runs.
    expect(findJava({ env: { JAVA_HOME: ".", PATH: "/usr/bin" }, platform: "linux", exists: has(new Set(["./bin/java", "/usr/bin/java"])), join })).toBe("/usr/bin/java");
    expect(findJava({ env: { JAVA_HOME: "C:\\Program Files\\jdk" }, platform: "win32", exists: has(new Set(["C:\\Program Files\\jdk/bin/java.exe"])), join })).toBe("C:\\Program Files\\jdk/bin/java.exe");
    expect(findJava({ env: { JAVA_HOME: "\\\\server\\tools\\jdk" }, platform: "win32", exists: has(new Set(["\\\\server\\tools\\jdk/bin/java.exe"])), join })).toBe("\\\\server\\tools\\jdk/bin/java.exe");
    expect(findJava({ env: { JAVA_HOME: "C:jdk", PATH: "\\\\server" }, platform: "win32", exists: () => true, join })).toBe(null);
    expect(findJava({ env: { JAVA_HOME: "jdk" }, platform: "win32", exists: has(new Set(["jdk/bin/java.exe"])), join })).toBe(null);
  });

  it("parses Apache's spaced, multi-line .sha512 format", () => {
    const text = `kafka-4.4.0-src.tgz: 94E118D8 E129017F 25EB923F 7F5E7203 68FAD489 BD6BB4EF
                     57427F1A E6127335 6812C8C7 AE0F36B0 13CB5085 5CA5B2BD
                     2FC54DE9 17B1C940 51D4C709 C6EACAC7\n`;
    expect(parseSha512File(text)).toBe(HEX);
    expect(parseSha512File(HEX.toLowerCase())).toBe(HEX);
    expect(() => parseSha512File("<html>404</html>")).toThrow();
  });

  it("writes a single-node KRaft config with forward-slash log dirs", () => {
    const props = serverProperties({ dataDir: "C:\\k\\data" });
    expect(props).toContain("process.roles=broker,controller");
    expect(props).toContain("listeners=PLAINTEXT://localhost:9092,CONTROLLER://localhost:9093");
    expect(props).toContain("log.dirs=C:/k/data");
    expect(props).toContain("offsets.topic.replication.factor=1");
  });

  it("reads the main class from a Kafka bin script", () => {
    expect(mainClassFromScript('#!/bin/bash\nexec $(dirname $0)/kafka-run-class.sh org.apache.kafka.tools.TopicCommand "$@"\n')).toBe(
      "org.apache.kafka.tools.TopicCommand",
    );
    // kafka-server-start.sh: options before a two-part class name.
    expect(mainClassFromScript('exec $base_dir/kafka-run-class.sh $EXTRA_ARGS kafka.Kafka "$@"')).toBe("kafka.Kafka");
    expect(mainClassFromScript('exec $(dirname $0)/kafka-run-class.sh -name kafkaServer -loggc kafka.Kafka "$@"')).toBe("kafka.Kafka");
    expect(mainClassFromScript('exec $(dirname $0)/kafka-run-class.sh kafka.tools.StorageTool "$@"')).toBe("kafka.tools.StorageTool");
    expect(mainClassFromScript("echo nothing here")).toBe(null);
  });

  it("builds a java command line with a wildcard classpath", () => {
    const args = javaArgs({ dist: "C:\\k\\dist", logsDir: "C:\\k\\logs", log4jConfig: "tools-log4j2.yaml", mainClass: "a.b.C", args: ["--x"] });
    expect(args).toEqual(expect.arrayContaining(["-cp", "C:/k/dist/libs/*", "a.b.C", "--x", "-Dlog4j2.configurationFile=C:/k/dist/config/tools-log4j2.yaml"]));
    expect(args.indexOf("a.b.C")).toBe(args.length - 2);
  });

  it("adds the short socket folder, a small initial heap and a crash-file path outside the repo", () => {
    const args = javaArgs({ dist: "/d", logsDir: "C:\\k\\logs", log4jConfig: "log4j2.yaml", mainClass: "kafka.Kafka", heap: "512m", socketTmp: "C:\\kafka-tmp" });
    expect(args).toEqual(expect.arrayContaining(["-Xmx512m", "-Xms64m", "-Djdk.net.unixdomain.tmpdir=C:/kafka-tmp", "-XX:ErrorFile=C:/k/logs/hs_err_pid%p.log"]));
    expect(javaArgs({ dist: "/d", logsDir: "/l", log4jConfig: "x", mainClass: "a.b.C" }).some((a) => a.includes("unixdomain"))).toBe(false);
  });

  it("points release files at Apache's current mirror first, then the archive", () => {
    expect(releaseUrls(BINARY_TARBALL)).toEqual([
      "https://downloads.apache.org/kafka/4.4.0/kafka_2.13-4.4.0.tgz",
      "https://archive.apache.org/dist/kafka/4.4.0/kafka_2.13-4.4.0.tgz",
    ]);
    expect(isSourceTarball("C:\\Downloads\\kafka-4.4.0-src.tgz")).toBe(true);
    expect(isSourceTarball("kafka_2.13-4.4.0.tgz")).toBe(false);
  });

  it("parses commands and rejects unknown ones", () => {
    expect(parseArgs(["install"])).toMatchObject({ command: "install", tarball: null, fromSource: false });
    expect(parseArgs(["install", "--from-source"]).fromSource).toBe(true);
    expect(parseArgs(["install", "--tarball", "kafka-4.4.0-src.tgz"]).fromSource).toBe(true);
    expect(parseArgs(["install", "--tarball", "x.tgz"])).toMatchObject({ command: "install", tarball: "x.tgz", fromSource: false });
    expect(parseArgs(["cli", "kafka-topics", "--list"]).rest).toEqual(["kafka-topics", "--list"]);
    // pnpm forwards the "--" in `pnpm run kafka:cli -- <tool>`; only that one leading separator is dropped.
    expect(parseArgs(["cli", "--", "kafka-topics", "--", "x"]).rest).toEqual(["kafka-topics", "--", "x"]);
    expect(parseArgs(["install", "--", "--from-source"]).fromSource).toBe(true);
    expect(() => parseArgs(["cli", "--"])).toThrow();
    expect(() => parseArgs(["nuke"])).toThrow(/Usage/);
    expect(() => parseArgs(["install", "--tarball"])).toThrow();
    expect(() => parseArgs(["cli"])).toThrow();
  });
});
