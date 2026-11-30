// Fetches the pinned lakehouse artifacts into data/lakehouse/vendor/ and verifies each one
// against the checksum its publisher hosts. A mismatch deletes the file and exits non-zero,
// so a tampered or truncated download can never reach a Docker build.
import { createHash } from "node:crypto";
import { createReadStream, createWriteStream, existsSync, mkdirSync, readFileSync, renameSync, rmSync, copyFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { fileURLToPath, pathToFileURL } from "node:url";

const lakehouseRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
export const vendorDir = join(lakehouseRoot, "vendor");

export function loadArtifacts() {
  return JSON.parse(readFileSync(join(lakehouseRoot, "versions.json"), "utf8")).artifacts;
}

// Accepts the checksum formats used by Apache and Maven Central:
//   "<hex>"                                  (Maven .sha1 / .sha512)
//   "<hex>  <filename>"                      (sha512sum style, current Apache releases)
//   "<filename>: AB12 CD34 ...\n  EF56 ..."  (older gpg --print-md style, spread over lines)
export function parseChecksum(text, algorithm) {
  const hexLength = { sha1: 40, sha256: 64, sha512: 128 }[algorithm];
  if (!hexLength) throw new Error(`Unsupported checksum algorithm: ${algorithm}`);
  let body = text.trim();
  const gpgStyle = body.match(/^[^\s:]+:\s*([\s\S]+)$/);
  if (gpgStyle && !/^[0-9a-fA-F]+\s/.test(body)) body = gpgStyle[1];
  const firstToken = body.split(/\s+/)[0];
  const candidate = firstToken.length === hexLength ? firstToken : body.replace(/\s+/g, "");
  const hex = candidate.toLowerCase();
  if (!new RegExp(`^[0-9a-f]{${hexLength}}$`).test(hex)) {
    throw new Error(`Could not read a ${algorithm} checksum from: ${text.slice(0, 80)}`);
  }
  return hex;
}

export async function hashFile(path, algorithm) {
  const hash = createHash(algorithm);
  await pipeline(createReadStream(path), hash);
  return hash.digest("hex");
}

export async function verifyFile(path, algorithm, expectedHex) {
  const actual = await hashFile(path, algorithm);
  return { ok: actual === expectedHex.toLowerCase(), actual };
}

async function download(url, destination) {
  const response = await fetch(url);
  if (!response.ok || !response.body) throw new Error(`GET ${url} returned HTTP ${response.status}`);
  const partial = `${destination}.part`;
  await pipeline(Readable.fromWeb(response.body), createWriteStream(partial));
  renameSync(partial, destination);
}

async function fetchText(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`GET ${url} returned HTTP ${response.status}`);
  return response.text();
}

async function main() {
  mkdirSync(vendorDir, { recursive: true });
  const downloadsDir = process.env.LAKEHOUSE_DOWNLOADS ?? join(homedir(), "Downloads");
  const failures = [];

  for (const artifact of loadArtifacts()) {
    const target = join(vendorDir, artifact.file);
    try {
      if (!existsSync(target)) {
        const localCopy = join(downloadsDir, artifact.file);
        if (artifact.preferLocalCopy && existsSync(localCopy)) {
          copyFileSync(localCopy, target);
          console.log(`copied   ${artifact.file} from ${downloadsDir}`);
        } else {
          console.log(`fetching ${artifact.url}`);
          await download(artifact.url, target);
        }
      }
      const expected = parseChecksum(await fetchText(artifact.checksumUrl), artifact.algorithm);
      const { ok, actual } = await verifyFile(target, artifact.algorithm, expected);
      if (!ok) {
        rmSync(target, { force: true });
        failures.push(`${artifact.file}: ${artifact.algorithm} mismatch (expected ${expected}, got ${actual}); file deleted`);
        continue;
      }
      console.log(`verified ${artifact.file} ${artifact.algorithm}=${actual}`);
    } catch (error) {
      failures.push(`${artifact.file}: ${error.message}`);
    }
  }

  if (failures.length > 0) {
    console.error(`\nlakehouse:fetch FAILED (${failures.length}):\n- ${failures.join("\n- ")}`);
    process.exit(1);
  }
  console.log("\nlakehouse:fetch OK: all artifacts verified.");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
}
