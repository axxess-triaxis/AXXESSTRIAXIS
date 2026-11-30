import { describe, expect, it } from "vitest";
import {
  BINARY_TARBALL,
  KAFKA_VERSION,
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
    expect(l.builtTarball).toMatch(new RegExp(`kafka_2\\.13-${KAFKA_VERSION.replace(/\./g, "\\.")}\\.tgz$`));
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
    expect(mainClassFromScript('exec $(dirname $0)/kafka-run-class.sh -name kafkaServer -loggc kafka.Kafka "$@"')).toBe(null);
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
    expect(() => parseArgs(["nuke"])).toThrow(/Usage/);
    expect(() => parseArgs(["install", "--tarball"])).toThrow();
    expect(() => parseArgs(["cli"])).toThrow();
  });
});
