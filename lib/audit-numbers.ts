/** Number tokenizer and filter for `pnpm audit:numbers` (docs/question-guide.md §8). */

// One tokenizer for both sides: optional sign, grouped (1,234,567) or plain
// digits, optional decimals, or a bare decimal (.05). A comma that doesn't
// form a thousands group ("120,12") separates two numbers. A sign may sit
// before a currency symbol ("−$12") or right after a word ("by−12%"); the
// currency symbol is dropped from the token.
const NUM = /(?<![\d.])([+\-−]?)([$€£¥]\s*)?((?:\d{1,3}(?:,\d{3})+(?!\d)|\d+)(?:\.\d+)?|\.\d+)(?!\d)/g;

/** Canonical form: no grouping commas or plus sign, ASCII minus, leading 0, no trailing fractional zeros. */
export function norm(raw: string): string {
  let n = raw.replace(/,/g, "").replace("−", "-").replace(/^\+/, "");
  n = n.replace(/^(-?)\./, "$10.");
  if (n.includes(".")) n = n.replace(/0+$/, "").replace(/\.$/, "");
  return n;
}

export function tokens(text: string): { raw: string; n: string; currency: boolean; after: string }[] {
  return [...text.matchAll(NUM)].map((m) => {
    const end = m.index! + m[0].length;
    const raw = m[1] + m[3];
    const currency = Boolean(m[2]) || /[$€£¥]\s*$/.test(text.slice(Math.max(0, m.index! - 6), m.index!));
    return { raw, n: norm(raw), currency, after: text.slice(end, end + 16) };
  });
}

/** Numbers worth checking: skips bare years and small bare counts, keeps anything with a unit. */
export function auditNumbers(text: string): string[] {
  const out = new Set<string>();
  for (const { raw, n, currency, after } of tokens(text)) {
    const unit =
      currency ||
      /^\s*(%|x\b|×|per\b|percent|percentage|points?\b|pp\b|years?\b|million|billion|trillion)/i.test(after) ||
      /^\s*[–-]\s*[\d.,]+\s*(%|percent)/i.test(after) || // first end of a range: 10–20%
      /^\s*:\s*\d/.test(after); // ratio: 3:1
    const bareInt = /^[+\-−]?[\d,]+$/.test(raw) && !raw.includes(",");
    const v = Number(n);
    if (bareInt && !unit && v >= 1900 && v <= 2100) continue;
    if (bareInt && !unit && Math.abs(v) <= 10) continue;
    out.add(n);
  }
  return [...out];
}
