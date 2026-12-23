// A cheap check on wording a model wrote: every figure in the answer should appear in the question or the sources.
// It cannot judge a claim that has no figure in it.
function figuresIn(text: string): string[] {
  return (text.match(/\d[\d,.]*/g) ?? []).map((figure) => figure.replace(/,/g, "").replace(/\.$/, ""));
}

export function unsupportedFigures(answer: string, evidence: string[]): string[] {
  const known = new Set(evidence.flatMap(figuresIn));
  const claims = answer
    .replace(/^\s*\d+[.)]\s/gm, "") // numbered lists
    .replace(/\[\d+\]/g, ""); // citation markers
  return [...new Set(figuresIn(claims))].filter((figure) => !known.has(figure));
}
