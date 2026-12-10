/** Number tokenizer and filter for `pnpm audit:numbers` (docs/question-guide.md §8). */

// One tokenizer for both sides: optional sign, grouped (1,234,567) or plain
// digits, optional decimals, or a bare decimal (.05). A comma that doesn't
// form a thousands group ("120,12") separates two numbers.
const NUM = /(?<![\w.])([+\-−]?(?:\d{1,3}(?:,\d{3})+(?!\d)|\d+)(?:\.\d+)?|[+\-−]?\.\d+)(?!\d)/g;

/** Canonical form: no grouping commas or plus sign, ASCII minus, leading 0, no trailing fractional zeros. */
export function norm(raw: string): string {
  let n = raw.replace(/,/g, "").replace("−", "-").replace(/^\+/, "");
  n = n.replace(/^(-?)\./, "$10.");
  if (n.includes(".")) n = n.replace(/0+$/, "").replace(/\.$/, "");
  return n;
}

export function tokens(text: string): { raw: string; n: string; before: string; after: string }[] {
  return [...text.matchAll(NUM)].map((m) => {
    const end = m.index! + m[0].length;
    return { raw: m[1], n: norm(m[1]), before: text.slice(Math.max(0, m.index! - 2), m.index!), after: text.slice(end, end + 16) };
  });
}

/** Numbers worth checking: skips bare years and small bare counts, keeps anything with a unit. */
export function auditNumbers(text: string): string[] {
  const out = new Set<string>();
  for (const { raw, n, before, after } of tokens(text)) {
    const unit =
      /[$€£¥]\s*$/.test(before) ||
      /^\s*(%|x\b|×|per\b|percent|percentage|points?\b|pp\b|years?\b|million|billion|trillion)/i.test(after);
    const bareInt = /^[+\-−]?[\d,]+$/.test(raw) && !raw.includes(",");
    const v = Number(n);
    if (bareInt && !unit && v >= 1900 && v <= 2100) continue;
    if (bareInt && !unit && Math.abs(v) <= 10) continue;
    out.add(n);
  }
  return [...out];
}
