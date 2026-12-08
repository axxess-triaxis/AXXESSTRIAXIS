import { describe, expect, it } from "vitest";
import { parseMillions } from "./money";

describe("parseMillions (CodeQL js/incomplete-sanitization)", () => {
  it("reads demo budget strings such as $4.2M", () => {
    expect(parseMillions("$4.2M")).toBe(4.2);
    expect(parseMillions("$12M")).toBe(12);
  });

  it("removes every currency sign, comma and unit letter, not only the first one", () => {
    expect(parseMillions("$$1,250.5MM")).toBe(1250.5);
  });

  it("returns NaN for a value with no number in it", () => {
    expect(parseMillions("TBD")).toBeNaN();
  });
});
