import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parseScheduleInput } from "./schedule";

// Characterisation test (gap 7, 2026-12-16). The golden file holds parseScheduleInput's output on
// main for each case below, recorded before the parser was split into per-field parsers. Comparing
// JSON strings also pins error order and the order of keys in `value`.
const golden = JSON.parse(
  readFileSync(join(process.cwd(), "src/services/leadSourcing/__fixtures__/parseScheduleInput.golden.json"), "utf8"),
) as Array<[string, unknown]>;

const cases: Array<[string, unknown, boolean]> = [
  ["empty body, create", null, false],
  ["array body, create", [1, 2], false],
  ["minimal valid create", { name: "Leads", segment: "clinic", countries: ["IN"] }, false],
  ["full valid create", { name: " A  b ", segment: "BROKERAGE", countries: ["ae", "in", "AE"], cities: ["Dubai", "", " Pune "], perRun: 5, cadence: "monthly", dayOfWeek: null, dayOfMonth: 28, hourLocal: 0, timezone: "Asia/Dubai", enabled: false }, false],
  ["every field wrong, create", { name: 5, segment: "   ", countries: ["ZZ"], cities: "Dubai", perRun: 50.5, cadence: "hourly", dayOfWeek: -1, dayOfMonth: 29, hourLocal: 23.5, timezone: "Nowhere/Zone", enabled: 1 }, false],
  ["countries not array", { name: "x", segment: "y", countries: "IN" }, false],
  ["eleven cities", { name: "x", segment: "y", countries: ["IN"], cities: Array.from({ length: 11 }, (_, i) => `c${i}`) }, false],
  ["cities null", { name: "x", segment: "y", countries: ["IN"], cities: null }, false],
  ["long strings are cut", { name: "n".repeat(100), segment: "S".repeat(50), countries: ["IN"], timezone: "UTC" }, false],
  ["perRun bounds", { name: "x", segment: "y", countries: ["IN"], perRun: 50, hourLocal: 23, dayOfWeek: 6 }, false],
  ["perRun too low", { name: "x", segment: "y", countries: ["IN"], perRun: 4 }, false],
  ["empty partial", {}, true],
  ["partial with undefined values", { perRun: undefined, cadence: undefined, hourLocal: undefined, timezone: undefined, enabled: undefined }, true],
  ["partial name and days", { name: "New", dayOfWeek: 0, dayOfMonth: null }, true],
  ["partial bad days", { dayOfWeek: "1", dayOfMonth: 0 }, true],
  ["partial countries and cities", { countries: [], cities: [] }, true],
  ["partial timezone", { timezone: "  Asia/Kolkata  " }, true],
];

describe("parseScheduleInput (characterisation)", () => {
  it("has a golden output for every case", () => {
    expect(golden.map(([name]) => name)).toEqual(cases.map(([name]) => name));
  });

  it.each(cases.map((testCase, index) => [testCase[0], index] as const))("%s", (_name, index) => {
    const [, body, partial] = cases[index];
    expect(JSON.stringify(parseScheduleInput(body, partial))).toBe(JSON.stringify(golden[index][1]));
  });
});
