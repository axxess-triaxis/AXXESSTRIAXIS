import { afterEach, describe, expect, it, vi } from "vitest";
import { randomId } from "./random";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("randomId (Sonar S2245: no Math.random for ids and nonces)", () => {
  it("returns a UUID from the platform CSPRNG", () => {
    expect(randomId()).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });

  it("prefixes when asked", () => {
    expect(randomId("exec")).toMatch(/^exec-[0-9a-f-]{36}$/);
  });

  it("uses getRandomValues when randomUUID is missing (browsers outside a secure context), never Math.random", () => {
    const mathRandom = vi.spyOn(Math, "random");
    const getRandomValues = vi.fn(<T extends ArrayBufferView | null>(array: T) => globalThis.crypto.getRandomValues(array));
    const id = randomId("audit", { getRandomValues } as unknown as Crypto);
    expect(id).toMatch(/^audit-[0-9a-f]{32}$/);
    expect(getRandomValues).toHaveBeenCalledTimes(1);
    expect(mathRandom).not.toHaveBeenCalled();
  });

  it("refuses to make an id without a CSPRNG rather than falling back to Math.random", () => {
    expect(() => randomId("audit", null)).toThrow(/secure random/);
  });
});
