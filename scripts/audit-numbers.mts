/**
 * List numbers in a question's prompt, figure and explanation that don't
 * appear literally in any cited excerpt or locator. Not an error: many are
 * rounded or recomputed. It is a checklist for the checker, who confirms
 * each one is sourced or recomputed (docs/question-guide.md §2, §8).
 *
 *   pnpm audit:numbers [batch-id | question-id]
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { DOMAINS, QuestionSchema } from "../lib/schema";

const filter = process.argv[2];
const dir = join(import.meta.dirname, "..", "content", "questions");
const NUM = /(?<![\w.])(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)/g;

/** Numbers worth checking: skips bare years and small integers (counts, "3 options"). */
function auditNumbers(text: string): string[] {
  const out = new Set<string>();
  for (const m of text.matchAll(NUM)) {
    const raw = m[1].replace(/,/g, "");
    const v = Number(raw);
    if (!raw.includes(".") && (v <= 10 || (v >= 1900 && v <= 2100))) continue;
    out.add(raw);
  }
  return [...out];
}

const found = (n: string, hay: Set<string>) => hay.has(n) || hay.has(n.replace(/\.?0+$/, ""));

let flagged = 0;
let total = 0;
for (const d of DOMAINS) {
  const p = join(dir, d.id);
  if (!statSync(p, { throwIfNoEntry: false })) continue;
  for (const f of readdirSync(p).sort()) {
    const q = QuestionSchema.parse(JSON.parse(readFileSync(join(p, f), "utf8")));
    if (filter && q.pipeline?.batch !== filter && q.id !== filter) continue;
    total++;
    const hay = new Set(
      q.sources
        .map((s) => `${s.excerpt} ${s.locator ?? ""}`)
        .join(" ")
        .replace(/(\d),(\d{3})/g, "$1$2")
        .match(/\d+(?:\.\d+)?/g) ?? [],
    );
    const missing = auditNumbers(`${q.prompt} ${q.figure} ${q.explanation}`).filter((n) => !found(n, hay));
    if (missing.length) {
      flagged++;
      console.log(`${d.id}/${q.id}: ${missing.join(", ")}`);
    }
  }
}
console.log(`\n${flagged} of ${total} question(s) have numbers not quoted literally in an excerpt or locator.`);
console.log("Confirm each is in a cited source or recomputed (say how in locator).");
