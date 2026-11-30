// @vitest-environment node
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { loadArtifacts, parseChecksum, verifyFile } from "./fetch-vendor.mjs";

const lakehouseRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const tempDirs = [];

function tempFile(contents) {
  const dir = mkdtempSync(join(tmpdir(), "lakehouse-"));
  tempDirs.push(dir);
  const path = join(dir, "artifact.jar");
  writeFileSync(path, contents);
  return path;
}

afterEach(() => {
  while (tempDirs.length) rmSync(tempDirs.pop(), { recursive: true, force: true });
});

describe("lakehouse fetch-vendor checksum guard", () => {
  it("accepts an untouched file and rejects a tampered one", async () => {
    const original = "iceberg runtime bytes";
    const expected = createHash("sha512").update(original).digest("hex");
    expect((await verifyFile(tempFile(original), "sha512", expected)).ok).toBe(true);
    expect((await verifyFile(tempFile(`${original}!`), "sha512", expected)).ok).toBe(false);
  });

  it("reads Maven, sha512sum and gpg-style checksum files", () => {
    const hex = createHash("sha512").update("x").digest("hex");
    const gpg = `spark.tgz: ${hex.toUpperCase().match(/.{1,8}/g).join(" ").replace(/(.{72})/g, "$1\n ")}`;
    expect(parseChecksum(hex, "sha512")).toBe(hex);
    expect(parseChecksum(`${hex}  spark.tgz\n`, "sha512")).toBe(hex);
    expect(parseChecksum(gpg, "sha512")).toBe(hex);
    expect(() => parseChecksum("<html>404</html>", "sha512")).toThrow();
  });

  it("pins every artifact to a publisher checksum and keeps compose build args in sync", () => {
    const artifacts = loadArtifacts();
    const compose = readFileSync(join(lakehouseRoot, "docker-compose.yml"), "utf8");
    for (const artifact of artifacts) {
      expect(artifact.checksumUrl.startsWith("https://")).toBe(true);
      expect(["sha1", "sha512"]).toContain(artifact.algorithm);
      expect(compose).toContain(artifact.file);
    }
  });
});
