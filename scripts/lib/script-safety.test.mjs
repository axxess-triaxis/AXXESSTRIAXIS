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
import { stripLineComments } from "./text.mjs";
import { readFileSync } from "node:fs";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join, relative } from "node:path";

describe("resolveExecutable (Sonar S4036: no command lookup through relative PATH entries)", () => {
  const executableName = process.platform === "win32" ? "fake-tool.exe" : "fake-tool";

  function withTree(run, base = tmpdir()) {
    const root = mkdtempSync(join(base, "resolve-exe-"));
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
    }, process.cwd()); // same drive as the cwd, so relative() gives a relative path on Windows too
  });

  it.skipIf(process.platform === "win32")("skips a file without execute permission and keeps looking", () => {
    withTree((root) => {
      const first = join(root, "first");
      const second = join(root, "second");
      mkdirSync(first);
      mkdirSync(second);
      writeFileSync(join(first, executableName), "", { mode: 0o644 });
      writeFileSync(join(second, executableName), "", { mode: 0o755 });
      expect(resolveExecutable("fake-tool", { PATH: [first, second].join(delimiter) })).toBe(join(second, executableName));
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

describe("review follow-ups on PR 618", () => {
  it("accepts branch names git accepts, such as _release and renovate/foo+bar", () => {
    for (const name of ["_release", "renovate/foo+bar", "user@team/topic", "fix/a=b,c#1%"]) {
      expect(assertSafeGitRef(name)).toBe(name);
    }
    expect(() => assertSafeGitRef("main@{1}")).toThrow(/Refusing unsafe git/);
  });

  it("does not take a plain path ending in /lite for the Lite URL", () => {
    expect(pointsAtLiteSurface('webDir: "dist/lite", url: "https://app.axxess.dev"')).toBe(false);
    expect(pointsAtLiteSurface('const x = "../lite";')).toBe(false);
    expect(pointsAtLiteSurface(readFileSync("apps/mobile-lite-capacitor/capacitor.config.ts", "utf8"))).toBe(true);
  });

  it("stripLineComments gives the same result as /\\/\\/.*$/gm for every JS line terminator", () => {
    const samples = [
      "a // x\nb",
      "// note\rimport { DashboardSection } from './features/dashboard';",
      "x // y\r\nz // w",
      "p // q\u2028r\u2029s // t",
      "no comment",
      "http://example.com // url then comment",
    ];
    for (const sample of samples) expect(stripLineComments(sample)).toBe(sample.replace(/\/\/.*$/gm, ""));
  });
});

describe("review round 2 on PR 618", () => {
  it("accepts every branch name git check-ref-format accepts, such as release! and café", () => {
    for (const name of ["release!", "café", "a;b", "it's", "x$y", "renovate/foo+bar", `feat/${"a".repeat(240)}`]) expect(assertSafeGitRef(name)).toBe(name);
  });

  it.each([
    ["a leading dash", "-x"],
    ["a component starting with a dot", "feat/.hidden"],
    ["a leading dot", ".hidden"],
    ["a control character", "a\u0001b"],
    ["a tilde", "a~1"],
    ["a caret", "a^"],
    ["a colon", "a:b"],
    ["a question mark", "a?"],
    ["an asterisk", "a*"],
    ["an open bracket", "a[b"],
    ["a backslash", String.raw`a\b`],
    ["a lone @", "@"],
    ["a .lock component", "feat.lock/x"],
  ])("still refuses %s", (_label, value) => {
    expect(() => assertSafeGitRef(value)).toThrow(/Refusing unsafe git/);
  });

  it.runIf(process.platform === "win32")("skips a .cmd or .bat launcher and returns the native .exe later on PATH", () => {
    const root = mkdtempSync(join(tmpdir(), "resolve-bat-"));
    try {
      const first = join(root, "first");
      const second = join(root, "second");
      mkdirSync(first);
      mkdirSync(second);
      writeFileSync(join(first, "fake-tool.cmd"), "");
      writeFileSync(join(first, "fake-tool.bat"), "");
      writeFileSync(join(second, "fake-tool.exe"), "");
      const env = { PATH: [first, second].join(delimiter), PATHEXT: ".CMD;.BAT;.EXE" };
      expect(resolveExecutable("fake-tool", env)).toBe(join(second, "fake-tool.exe"));
      expect(() => resolveExecutable("fake-tool", { ...env, PATH: first })).toThrow(/batch launchers/);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
