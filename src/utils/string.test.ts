import { describe, expect, it } from "vitest";
import { compactLabel, cutAtFirst, splitOnTags, trimCharBoth, trimCharEnd, trimCharsEnd, trimEndWhile, trimTrailingBlanksPerLine } from "./string";

describe("compactLabel", () => {
  it("trims and normalizes whitespace", () => {
    expect(compactLabel("  AXXESS   Enterprise   SaaS  ")).toBe("AXXESS Enterprise SaaS");
  });
});

describe("linear-time trimming helpers (Sonar S8786 super-linear regex replacements)", () => {
  it("trims a repeated character from the end, the start or both ends", () => {
    expect(trimCharEnd("https://x.dev///", "/")).toBe("https://x.dev");
    expect(trimCharEnd("Acme Pvt Ltd...", ".")).toBe("Acme Pvt Ltd");
    expect(trimCharBoth("--slug-value--", "-")).toBe("slug-value");
    expect(trimCharBoth("----", "-")).toBe("");
  });

  it("trims any of a set of characters from the end", () => {
    expect(trimCharsEnd("Founder, CEO |: –", new Set([",", "|", ":", "–", "-", " "]))).toBe("Founder, CEO");
  });

  it("cuts a string at the first of several characters", () => {
    expect(cutAtFirst("acme.com/about?x=1#y", ["/", "?", "#"])).toBe("acme.com");
    expect(cutAtFirst("Disallow: /private*", ["*"])).toBe("Disallow: /private");
    expect(cutAtFirst("plain", ["/"])).toBe("plain");
  });

  it("removes trailing spaces and tabs from every line but keeps the newlines", () => {
    expect(trimTrailingBlanksPerLine("a  \nb\t\t\nc")).toBe("a\nb\nc");
  });

  it("splits text around HTML tags without a regex", () => {
    expect(splitOnTags("<p>Hello <b>World</b></p>")).toEqual(["", "Hello ", "World", "", ""]);
    expect(splitOnTags("a < b and no close")).toEqual(["a < b and no close"]);
  });

  it("stays fast on adversarial input that made the old regexes quadratic", () => {
    const dashes = `${"-".repeat(200_000)}x`;
    const angles = "<".repeat(200_000);
    const started = performance.now();
    trimCharBoth(dashes, "-");
    trimCharEnd(`${"/".repeat(200_000)}x`, "/");
    splitOnTags(angles);
    trimTrailingBlanksPerLine(" ".repeat(200_000));
    expect(performance.now() - started).toBeLessThan(500);
  });
});

describe("trimEndWhile", () => {
  it("trims every Unicode space \\s matches, like /[\\s,|:–(-]+$/", () => {
    const tail = (char: string) => /\s/.test(char) || [",", "|", ":", "–", "(", "-"].includes(char);
    for (const sample of ["Jane Doe,\u3000", "Jane Doe \u2003(", "\u3000", "Jane – \u202F"]) {
      expect(trimEndWhile(sample, tail)).toBe(sample.replace(/[\s,|:–(-]+$/, ""));
    }
  });
});
