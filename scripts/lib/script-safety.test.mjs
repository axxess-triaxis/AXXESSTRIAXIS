import { describe, expect, it } from "vitest";
import {
  assertAllowedHttpUrl,
  assertSafeGitRef,
  assertSafeId,
  githubOutputLine,
  resolveExecutable,
  safeLogText,
} from "./script-safety.mjs";
import { pointsAtLiteSurface } from "./lite-target.mjs";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join, relative } from "node:path";

describe("resolveExecutable (Sonar S4036: no command lookup through relative PATH entries)", () => {
  const executableName = process.platform === "win32" ? "fake-tool.exe" : "fake-tool";

  function withTree(run) {
    const root = mkdtempSync(join(tmpdir(), "resolve-exe-"));
    try {
      run(root);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  }

  it("returns the absolute path from the first absolute PATH directory that has the tool", () => {
    withTree((root) => {
      const bin = join(root, "bin");
      mkdirSync(bin);
      writeFileSync(join(bin, executableName), "", { mode: 0o755 });
      expect(resolveExecutable("fake-tool", { PATH: [join(root, "empty"), bin].join(delimiter), PATHEXT: ".EXE" })).toBe(join(bin, executableName));
    });
  });

  it("ignores relative PATH entries even when they lead to the tool", () => {
    withTree((root) => {
      writeFileSync(join(root, executableName), "", { mode: 0o755 });
      const relativeToCwd = relative(process.cwd(), root);
      expect(() => resolveExecutable("fake-tool", { PATH: [".", relativeToCwd].join(delimiter), PATHEXT: ".EXE" })).toThrow(/not found/);
    });
  });
});

describe("safeLogText (log injection, Sonar S5145)", () => {
  it("removes CR, LF and other control characters so one value cannot forge a second log line", () => {
    expect(safeLogText("ok\r\n[investor-sync] PASS forged")).toBe("ok  [investor-sync] PASS forged");
    expect(safeLogText("a\u2028b\u0000c\u001bd")).toBe("a b c d");
  });

  it("stringifies non-string values and caps very long values", () => {
    expect(safeLogText(42)).toBe("42");
    expect(safeLogText(undefined)).toBe("undefined");
    expect(safeLogText("x".repeat(5000), 10)).toBe("xxxxxxxxxx…");
  });
});

describe("assertSafeGitRef (indirect command injection, CodeQL js/indirect-command-line-injection)", () => {
  it("accepts ordinary branch and remote names", () => {
    expect(assertSafeGitRef("main")).toBe("main");
    expect(assertSafeGitRef("feat/opennlp-ingestion")).toBe("feat/opennlp-ingestion");
    expect(assertSafeGitRef("release-1.2.3_rc")).toBe("release-1.2.3_rc");
  });

  it.each([
    ["shell metacharacters", 'main"; rm -rf / #'],
    ["command substitution", "$(touch pwned)"],
    ["an option-looking name", "--upload-pack=evil"],
    ["parent traversal", "feat/../../etc"],
    ["whitespace", "two words"],
    ["an empty name", ""],
    ["a .lock suffix", "main.lock"],
  ])("rejects %s", (_label, value) => {
    expect(() => assertSafeGitRef(value)).toThrow(/Refusing unsafe git/);
  });
});

describe("assertAllowedHttpUrl (client-side request forgery, Sonar S8476)", () => {
  const policy = { hostSuffixes: [".supabase.co"], allowLocalhost: true };

  it("accepts an https URL on an allowed host suffix and local development hosts", () => {
    expect(assertAllowedHttpUrl("https://abcd.supabase.co/", policy).origin).toBe("https://abcd.supabase.co");
    expect(assertAllowedHttpUrl("http://127.0.0.1:54321", policy).origin).toBe("http://127.0.0.1:54321");
  });

  it.each([
    ["a foreign host", "https://evil.example.com"],
    ["a look-alike suffix", "https://supabase.co.evil.example"],
    ["plain http off localhost", "http://abcd.supabase.co"],
    ["credentials in the URL", "https://user:pass@abcd.supabase.co"],
    ["a non-URL", "not a url"],
  ])("rejects %s", (_label, value) => {
    expect(() => assertAllowedHttpUrl(value, policy)).toThrow(/Refusing/);
  });
});

describe("assertSafeId (API traversal, Sonar S7044)", () => {
  it("accepts UUIDs and numeric ids", () => {
    expect(assertSafeId("6f1c2b8e-1d2a-4c55-9a77-0b8f3d2e9c10")).toBe("6f1c2b8e-1d2a-4c55-9a77-0b8f3d2e9c10");
    expect(assertSafeId(1234)).toBe("1234");
  });

  it.each(["../admin", "1&select=*", "a/b", "", "x?y"])("rejects %s", (value) => {
    expect(() => assertSafeId(value)).toThrow(/Refusing unsafe id/);
  });
});

describe("githubOutputLine (GITHUB_OUTPUT injection)", () => {
  it("formats a key=value line", () => {
    expect(githubOutputLine("landing_sha", "a".repeat(40))).toBe(`landing_sha=${"a".repeat(40)}\n`);
  });

  it("refuses a value that would inject a second output", () => {
    expect(() => githubOutputLine("action", "deploy\naction=in-sync")).toThrow(/Refusing/);
    expect(() => githubOutputLine("bad key", "x")).toThrow(/Refusing/);
  });
});

describe("pointsAtLiteSurface (CodeQL js/incomplete-url-substring-sanitization)", () => {
  it("accepts a /lite route path or the exact Lite host", () => {
    expect(pointsAtLiteSurface('const appUrl = `${base}/lite`;')).toBe(true);
    expect(pointsAtLiteSurface('url: "https://lite.triaxisventures.com/app"')).toBe(true);
  });

  it("rejects a host that only contains the Lite host as a substring", () => {
    expect(pointsAtLiteSurface('url: "https://lite.triaxisventures.com.evil.example"')).toBe(false);
    expect(pointsAtLiteSurface('url: "https://evil.example/?next=lite.triaxisventures.com"')).toBe(false);
    expect(pointsAtLiteSurface('url: "https://app.axxess.dev/literal"')).toBe(false);
  });
});
