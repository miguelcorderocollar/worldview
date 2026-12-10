/**
 * Print a markdown table summarising the questions of one batch, for PR
 * descriptions and batch logs:  pnpm tsx scripts/batch-table.mts <batch-id>
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { DOMAINS, QuestionSchema } from "../lib/schema";

const batch = process.argv[2];
const dir = join(import.meta.dirname, "..", "content", "questions");
const rows: string[] = [];
const cell = (s: string) => s.replace(/\|/g, "\\|").replace(/\n/g, " ");
for (const d of DOMAINS) {
  const p = join(dir, d.id);
  if (!statSync(p, { throwIfNoEntry: false })) continue;
  for (const f of readdirSync(p).sort()) {
    const q = QuestionSchema.parse(JSON.parse(readFileSync(join(p, f), "utf8")));
    if (batch && q.pipeline?.batch !== batch) continue;
    const src = q.sources.filter((s) => s.kind !== "perception-survey").map((s) => `[${cell(s.publisher)}](${s.url})`).join("; ");
    rows.push(`| ${d.short} | ${cell(q.prompt)} | **${cell(q.options[q.answer])}** (${cell(q.options.join(" / "))}) | ${cell(q.figure)} | ${src} | ${q.pipeline?.checker_verdict ?? "—"} |`);
  }
}
console.log("| Domain | Question | Answer (options) | Figure | Sources | Check |\n| --- | --- | --- | --- | --- | --- |");
console.log(rows.join("\n"));
