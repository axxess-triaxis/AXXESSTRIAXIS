// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { supabaseAuthUrl, supabaseBaseUrl, supabaseDataApiUrl, supabaseStorageUrl } from "./supabaseEndpoints";

const base = "https://abcd.supabase.co";

function stub(values: Record<string, string>) {
  for (const name of ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_AXXESS_DATA_API_URL", "NEXT_PUBLIC_AXXESS_AUTH_URL", "NEXT_PUBLIC_AXXESS_STORAGE_URL"]) {
    vi.stubEnv(name, values[name] ?? "");
  }
}

describe("supabaseEndpoints", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("uses NEXT_PUBLIC_SUPABASE_URL for all three when nothing is split (today's behaviour)", () => {
    stub({ NEXT_PUBLIC_SUPABASE_URL: `${base}/` });
    expect([supabaseBaseUrl(), supabaseDataApiUrl(), supabaseAuthUrl(), supabaseStorageUrl()]).toEqual([base, base, base, base]);
  });

  it("moves only the data API when only its setting is set", () => {
    stub({ NEXT_PUBLIC_SUPABASE_URL: base, NEXT_PUBLIC_AXXESS_DATA_API_URL: "https://data.example.test//" });
    expect(supabaseDataApiUrl()).toBe("https://data.example.test");
    expect(supabaseAuthUrl()).toBe(base);
    expect(supabaseStorageUrl()).toBe(base);
    expect(supabaseBaseUrl()).toBe(base);
  });

  it("moves auth and storage independently", () => {
    stub({ NEXT_PUBLIC_SUPABASE_URL: base, NEXT_PUBLIC_AXXESS_AUTH_URL: "https://auth.example.test", NEXT_PUBLIC_AXXESS_STORAGE_URL: "https://files.example.test" });
    expect(supabaseDataApiUrl()).toBe(base);
    expect(supabaseAuthUrl()).toBe("https://auth.example.test");
    expect(supabaseStorageUrl()).toBe("https://files.example.test");
  });

  it("treats blank settings as unset and returns undefined when nothing is configured", () => {
    stub({ NEXT_PUBLIC_AXXESS_DATA_API_URL: "  " });
    expect(supabaseDataApiUrl()).toBeUndefined();
    expect(supabaseAuthUrl()).toBeUndefined();
  });
});

describe("callers go through supabaseEndpoints", () => {
  it("only these files read NEXT_PUBLIC_SUPABASE_URL directly", async () => {
    const { readdirSync, readFileSync } = await import("node:fs");
    const { join, relative, sep } = await import("node:path");
    const root = join(process.cwd(), "src");
    const walk = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
        entry.isDirectory() ? walk(join(dir, entry.name)) : /\.(ts|tsx)$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name) ? [join(dir, entry.name)] : [],
      );
    const readers = walk(root)
      .filter((file) => readFileSync(file, "utf8").includes("NEXT_PUBLIC_SUPABASE_URL"))
      .map((file) => relative(root, file).split(sep).join("/"))
      .sort();
    // New code that calls /rest/v1, /auth/v1 or /storage/v1 must use supabaseDataApiUrl,
    // supabaseAuthUrl or supabaseStorageUrl, so the plan's step 6-8 moves need no hunt.
    expect(readers).toEqual([
      "config/featureFlags.ts", // presence check only
      "features/beta-readiness/BetaReadinessSection.tsx", // presence check only
      "lib/env.ts", // public env passthrough
      "lib/supabaseEndpoints.ts",
      "providers/serviceProvider.ts", // public env passthrough
      "services/rag/embeddings/semanticEmbeddings.ts", // Edge Function (/functions/v1) stays on the project URL
      "services/rag/evaluation/retrievalHarness.ts", // local evaluation harness points the app at its backend
    ]);
  });
});
