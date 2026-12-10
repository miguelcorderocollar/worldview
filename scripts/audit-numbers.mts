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
import { auditNumbers, tokens } from "../lib/audit-numbers";
import { DOMAINS, QuestionSchema } from "../lib/schema";

const filter = process.argv[2];
const dir = join(import.meta.dirname, "..", "content", "questions");
let flagged = 0;
let total = 0;
for (const d of DOMAINS) {
  const p = join(dir, d.id);
  if (!statSync(p, { throwIfNoEntry: false })) continue;
  for (const f of readdirSync(p).sort()) {
    const q = QuestionSchema.parse(JSON.parse(readFileSync(join(p, f), "utf8")));
    if (filter && q.pipeline?.batch !== filter && q.id !== filter) continue;
    total++;
    const hay = new Set(tokens(q.sources.map((s) => `${s.excerpt} ${s.locator ?? ""}`).join(" ")).map((t) => t.n));
    const missing = auditNumbers(`${q.prompt} ${q.figure} ${q.explanation}`).filter((n) => !hay.has(n));
    if (missing.length) {
      flagged++;
      console.log(`${d.id}/${q.id}: ${missing.join(", ")}`);
    }
  }
}
if (total === 0) {
  console.error(`No questions matched "${filter}".`);
  process.exit(1);
}
console.log(`\n${flagged} of ${total} question(s) have numbers not quoted literally in an excerpt or locator.`);
console.log("Confirm each is in a cited source or recomputed (say how in locator).");
