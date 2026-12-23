// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "./route";

const sha = "0123456789abcdef0123456789abcdef01234567";

describe("GET /api/version", () => {
  beforeEach(() => {
    vi.stubEnv("VERCEL", "");
    vi.stubEnv("RENDER", "true");
    vi.stubEnv("NEXT_PUBLIC_DEPLOY_ENV", "staging");
    vi.stubEnv("NEXT_PUBLIC_DEPLOY_COMMIT_SHA", "");
  });

  afterEach(() => vi.unstubAllEnvs());

  it("returns the running commit, uncached", async () => {
    vi.stubEnv("RENDER_GIT_COMMIT", sha);
    const response = GET();
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toEqual({ commit: sha, environment: "staging", platform: "render" });
  });

  it("contains the exact text deploy-render.yml waits for", async () => {
    vi.stubEnv("RENDER_GIT_COMMIT", sha);
    expect(await GET().text()).toContain(`"commit":"${sha}"`);
  });

  it("says null when the host does not tell us the commit", async () => {
    vi.stubEnv("RENDER_GIT_COMMIT", "");
    expect(await GET().json()).toMatchObject({ commit: null });
  });
});
