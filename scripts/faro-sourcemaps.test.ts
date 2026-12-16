import { mkdir, mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import {
  FARO_SOURCEMAP_SETTINGS,
  FARO_UPLOAD_EXEC_OPTIONS,
  planFaroUpload,
  redactSecret,
  uploadFaroSourcemaps,
} from "./faro-sourcemaps.mjs";

const ready = { FARO_SOURCEMAP_API_KEY: "test-key", VERCEL_GIT_COMMIT_SHA: "21ab9c0f" };

describe("planFaroUpload", () => {
  it("skips without an API key", () => {
    expect(planFaroUpload({ distDir: ".next", env: {} }).skip).toMatch(/FARO_SOURCEMAP_API_KEY/);
  });

  it("skips without a commit SHA to use as bundle ID", () => {
    expect(planFaroUpload({ distDir: ".next", env: { FARO_SOURCEMAP_API_KEY: "k" } }).skip).toMatch(
      /VERCEL_GIT_COMMIT_SHA/,
    );
  });

  it("uploads the static maps with the commit SHA and never passes the key as an argument", () => {
    const { args } = planFaroUpload({ distDir: ".next", env: ready });
    expect(args).toEqual(
      expect.arrayContaining([
        "upload",
        FARO_SOURCEMAP_SETTINGS.endpoint,
        "2533",
        "1939884",
        "21ab9c0f",
        path.join(".next", "static"),
      ]),
    );
    expect(args).not.toContain("test-key");
    expect(args).not.toContain("--api-key");
  });

  // PR #621 review: Turbopack writes maps under .next/static/chunks/..., and faro-cli 0.13.4 only
  // searches the top folder unless --recursive is passed (findMapFiles(dir, recursive = false)).
  it("searches nested folders for maps", () => {
    expect(planFaroUpload({ distDir: ".next", env: ready }).args).toContain("--recursive");
  });

  // PR #621 review: without --keep-sourcemaps faro-cli deletes each map after uploading it, before
  // Sentry (which runs after this hook) can upload them. Sentry must stay the one that deletes.
  it("keeps the maps for Sentry's upload", () => {
    expect(planFaroUpload({ distDir: ".next", env: ready }).args).toContain("--keep-sourcemaps");
  });
});

describe("FARO_UPLOAD_EXEC_OPTIONS", () => {
  // PR #621 review: a hung curl must not hang `next build`; a timeout rejects into the "failed" path.
  it("bounds the CLI child process in time and output", () => {
    expect(FARO_UPLOAD_EXEC_OPTIONS.timeout).toBeGreaterThan(0);
    expect(FARO_UPLOAD_EXEC_OPTIONS.timeout).toBeLessThanOrEqual(5 * 60_000);
    expect(FARO_UPLOAD_EXEC_OPTIONS.maxBuffer).toBeGreaterThan(1024 * 1024);
  });
});

describe("uploadFaroSourcemaps", () => {
  it("does not run the CLI when skipped", async () => {
    const run = vi.fn();
    await expect(uploadFaroSourcemaps({ env: {}, run })).resolves.toBe("skipped");
    expect(run).not.toHaveBeenCalled();
  });

  it("runs the CLI when configured", async () => {
    const run = vi.fn().mockResolvedValue(undefined);
    await expect(uploadFaroSourcemaps({ env: ready, run })).resolves.toBe("uploaded");
    expect(run).toHaveBeenCalledWith(expect.stringMatching(/cli\.cjs$/), expect.arrayContaining(["upload"]));
  });

  it("never fails the build when the upload fails", async () => {
    const run = vi.fn().mockRejectedValue(new Error("curl: (6) could not resolve host"));
    await expect(uploadFaroSourcemaps({ env: ready, run })).resolves.toBe("failed");
  });

  // PR #621 review: with --gzip-contents faro-cli writes <output-path>/<timestamp>.tar.gz and only
  // removes it on success. A timeout or failure must not leave it in .next/static to be served.
  it("removes the archive faro-cli left behind when the upload fails, and keeps other files", async () => {
    const distDir = await mkdtemp(path.join(tmpdir(), "faro-"));
    const staticDir = path.join(distDir, "static");
    await mkdir(staticDir);
    await writeFile(path.join(staticDir, "existing.tar.gz"), "");
    const run = async () => {
      await writeFile(path.join(staticDir, "1764115200000.tar.gz"), "maps");
      throw new Error("Command failed: timed out");
    };
    try {
      await expect(uploadFaroSourcemaps({ distDir, env: ready, run })).resolves.toBe("failed");
      expect((await readdir(staticDir)).sort()).toEqual(["existing.tar.gz"]);
    } finally {
      await rm(distDir, { recursive: true, force: true });
    }
  });

  // PR #621 review, third round: cleanup must be verified, never assumed. A directory that cannot be
  // read, or an archive that cannot be removed, must fail the build rather than ship the archive.
  it("does not run the CLI when the output folder cannot be read beforehand", async () => {
    const run = vi.fn();
    const fs = {
      readdir: async () => {
        throw Object.assign(new Error("EACCES"), { code: "EACCES" });
      },
      rm: async () => {},
    };
    await expect(uploadFaroSourcemaps({ env: ready, run, fs })).resolves.toBe("failed");
    expect(run).not.toHaveBeenCalled();
  });

  it("treats a missing output folder as having no archives", async () => {
    const fs = {
      readdir: async () => {
        throw Object.assign(new Error("ENOENT"), { code: "ENOENT" });
      },
      rm: async () => {},
    };
    await expect(uploadFaroSourcemaps({ env: ready, run: async () => {}, fs })).resolves.toBe("uploaded");
  });

  it("fails the build when the folder cannot be read after the run", async () => {
    let calls = 0;
    const fs = {
      readdir: async () => {
        calls += 1;
        if (calls > 1) throw Object.assign(new Error("EIO"), { code: "EIO" });
        return [];
      },
      rm: async () => {},
    };
    await expect(uploadFaroSourcemaps({ env: ready, run: async () => {}, fs })).rejects.toThrow(/archive/);
  });

  it("fails the build when a new archive cannot be removed", async () => {
    let calls = 0;
    const fs = {
      readdir: async () => (++calls === 1 ? [] : ["1764115200000.tar.gz"]),
      rm: async () => {
        throw Object.assign(new Error("EPERM"), { code: "EPERM" });
      },
    };
    await expect(uploadFaroSourcemaps({ env: ready, run: async () => {}, fs })).rejects.toThrow(/archive/);
  });

  // Characterisation for the S1143 refactor (throw moved out of `finally`): a failed upload whose archive
  // cannot be removed still fails the build, rather than returning "failed".
  it("fails the build when the upload fails and its archive cannot be removed", async () => {
    let calls = 0;
    const fs = {
      readdir: async () => (++calls === 1 ? [] : ["1764115200000.tar.gz"]),
      rm: async () => {
        throw Object.assign(new Error("EPERM"), { code: "EPERM" });
      },
    };
    const run = vi.fn().mockRejectedValue(new Error("Command failed: timed out"));
    vi.spyOn(console, "warn").mockImplementation(() => {});
    await expect(uploadFaroSourcemaps({ env: ready, run, fs })).rejects.toThrow(/archive/);
  });

  it("fails the build when a removed archive is still listed afterwards", async () => {
    let calls = 0;
    const fs = {
      readdir: async () => (++calls === 1 ? [] : ["1764115200000.tar.gz"]),
      rm: async () => {},
    };
    await expect(uploadFaroSourcemaps({ env: ready, run: async () => {}, fs })).rejects.toThrow(/archive/);
  });

  // PR #621 review: CLI output and error messages are forwarded to build logs; the key must not be.
  it("redacts the API key from the logged failure message", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const run = async () => {
      throw new Error("curl -H 'Authorization: Bearer 1939884:test-key' failed");
    };
    try {
      await uploadFaroSourcemaps({ env: ready, run });
      const logged = warn.mock.calls.flat().join(" ");
      expect(logged).not.toContain("test-key");
      expect(logged).toContain("[REDACTED]");
    } finally {
      warn.mockRestore();
    }
  });
});

describe("redactSecret", () => {
  it("replaces every occurrence of the secret", () => {
    expect(redactSecret("a test-key b test-key", "test-key")).toBe("a [REDACTED] b [REDACTED]");
  });

  it("leaves text alone when there is no secret", () => {
    expect(redactSecret("plain", undefined)).toBe("plain");
  });
});
