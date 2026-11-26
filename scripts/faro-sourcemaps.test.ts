import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { FARO_SOURCEMAP_SETTINGS, planFaroUpload, uploadFaroSourcemaps } from "./faro-sourcemaps.mjs";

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
});
