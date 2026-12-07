// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { deployEnv, isOnVercel, publicDeployCommitSha, publicDeployEnvironment } from "./deployEnv";

const sha = "0123456789abcdef0123456789abcdef01234567";

describe("deployEnv", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("reads Render's commit and the per-service environment", () => {
    expect(deployEnv({ RENDER: "true", RENDER_GIT_COMMIT: sha, NEXT_PUBLIC_DEPLOY_ENV: "staging" } as NodeJS.ProcessEnv)).toEqual({
      platform: "render",
      environment: "staging",
      commitSha: sha,
    });
  });

  it("treats a Render pull-request preview as preview when no environment is set", () => {
    expect(deployEnv({ RENDER: "true", IS_PULL_REQUEST: "true" } as NodeJS.ProcessEnv).environment).toBe("preview");
    expect(deployEnv({ RENDER: "true" } as NodeJS.ProcessEnv).environment).toBe("production");
  });

  it("still reads Vercel while some sites are there", () => {
    expect(deployEnv({ VERCEL: "1", VERCEL_ENV: "preview", VERCEL_GIT_COMMIT_SHA: sha } as NodeJS.ProcessEnv)).toEqual({
      platform: "vercel",
      environment: "preview",
      commitSha: sha,
    });
  });

  it("falls back to NODE_ENV locally and ignores blank values", () => {
    expect(deployEnv({ NODE_ENV: "test", RENDER: " ", VERCEL: "" } as NodeJS.ProcessEnv)).toEqual({
      platform: "local",
      environment: "test",
      commitSha: undefined,
    });
  });

  it("knows when it is on Vercel", () => {
    expect(isOnVercel({ VERCEL: "1" } as NodeJS.ProcessEnv)).toBe(true);
    expect(isOnVercel({ RENDER: "true" } as NodeJS.ProcessEnv)).toBe(false);
  });

  it("prefers the host-neutral public names over the Vercel ones", () => {
    vi.stubEnv("NEXT_PUBLIC_VERCEL_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_DEPLOY_ENV", "staging");
    vi.stubEnv("NEXT_PUBLIC_DEPLOY_COMMIT_SHA", sha);
    expect(publicDeployEnvironment()).toBe("staging");
    expect(publicDeployCommitSha()).toBe(sha);
  });

  it("keeps the Vercel public names as a fallback", () => {
    vi.stubEnv("NEXT_PUBLIC_DEPLOY_ENV", "");
    vi.stubEnv("NEXT_PUBLIC_VERCEL_ENV", "preview");
    expect(publicDeployEnvironment()).toBe("preview");
  });
});
