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
// One tokenizer for both sides: optional sign, grouped (1,234,567) or plain
// digits, optional decimals, or a bare decimal (.05).
const NUM = /(?<![\w.,])([-−]?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?|[-−]?\.\d+)(?![\d,]*\d)/g;

/** Canonical form: no grouping commas, ASCII minus, leading 0, no trailing fractional zeros. */
function norm(raw: string): string {
  let n = raw.replace(/,/g, "").replace("−", "-");
  n = n.replace(/^(-?)\./, "$10.");
  if (n.includes(".")) n = n.replace(/0+$/, "").replace(/\.$/, "");
  return n;
}

function tokens(text: string): { n: string; after: string }[] {
  return [...text.matchAll(NUM)].map((m) => ({ n: norm(m[1]), after: text.slice(m.index! + m[0].length, m.index! + m[0].length + 12) }));
}

/** Numbers worth checking: skips bare years and small bare counts, keeps anything with a unit. */
function auditNumbers(text: string): string[] {
  const out = new Set<string>();
  for (const { n, after } of tokens(text)) {
    const unit = /^\s?(%|x\b|×|per\b|percent|percentage|points?\b|pp\b|years?\b|million|billion)/i.test(after);
    const v = Number(n);
    const bareInt = /^-?\d+$/.test(n);
    if (bareInt && !unit && v >= 1900 && v <= 2100) continue;
    if (bareInt && !unit && Math.abs(v) <= 10) continue;
    out.add(n);
  }
  return [...out];
}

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
    const missing = auditNumbers(`${q.prompt} ${q.figure} ${q.explanation}`).filter((n) => !hay.has(n) && !hay.has(n.replace(/^-/, "")));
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
