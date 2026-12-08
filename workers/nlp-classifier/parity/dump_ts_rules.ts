// Runs the real TypeScript rules over parity/inputs.jsonl and writes one JSON line per input.
//   npx --yes tsx@4.20.6 workers/nlp-classifier/parity/dump_ts_rules.ts <inputs.jsonl> <output.jsonl>
// Used by workers/nlp-classifier/tests/test_parity.py (committed output + a live rerun in CI).
import { readFileSync, writeFileSync } from "node:fs";
import { classifyAiPrompt } from "../../../src/services/ai/prompt-classifier";

const [inputPath, outputPath] = process.argv.slice(2);
if (!inputPath || !outputPath) {
  throw new Error("usage: dump_ts_rules.ts <inputs.jsonl> <output.jsonl>");
}

const lines = readFileSync(inputPath, "utf8").split("\n").filter((line) => line.trim().length > 0);
const out = lines.map((line) => {
  const { id, text } = JSON.parse(line) as { id: string; text: string };
  const result = classifyAiPrompt({
    prompt: text,
    context: { organizationId: "parity", userId: "parity", userRole: "member" },
  });
  return JSON.stringify({ id, sensitivity: result.sensitivity, category: result.category, language: result.language });
});
writeFileSync(outputPath, `${out.join("\n")}\n`, "utf8");
console.log(`${out.length} rows written to ${outputPath}`);
