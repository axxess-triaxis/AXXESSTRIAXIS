// Reads demo budget strings such as "$4.2M" as a number of millions. Every "$", "," and "M" is
// removed, not only the first one (the old .replace("$", "") left later ones in place: CodeQL
// js/incomplete-sanitization).
export function parseMillions(value: string) {
  return Number.parseFloat(value.replaceAll(/[$,M]/g, ""));
}
