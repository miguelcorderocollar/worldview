import type { DomainId } from "./domains";
import type { LevelStat, MissSummary, Summary } from "./scoring";

/**
 * Result link codes: `/r/<code>`.
 *
 * The code is base64url of a fixed-size byte record, so links are short and
 * carry only the summary (no question ids, nothing about the taker):
 *
 *   byte  0      version (1 or 2)
 *   byte  1      total questions (1–200)
 *   byte  2      correct
 *   bytes 3–4    chimp baseline × 100 (uint16, big-endian)
 *   bytes 5–6    mean stated confidence × 1000
 *   bytes 7–8    Brier score × 10000
 *   bytes 9–30   per domain, in V1_DOMAINS order: answered, correct
 *   bytes 31–38  per confidence level (guessing, somewhat, fairly, certain): answered, correct
 *   byte  39     v1: checksum
 *
 * Version 2 (issue #18) appends the miss-size summary:
 *
 *   byte  39     misses with a scale
 *   bytes 40–42  close, off, far-off misses
 *   bytes 43–44  sum of normalised miss distances × 100
 *   bytes 45–46  misses too high, too low
 *   byte  47     checksum
 *
 * New links are always v2; v1 links keep decoding (without miss size).
 *
 * The domain order is frozen per version. Adding or reordering domains needs
 * a new version; old links keep decoding with their own order.
 */
const V1_DOMAINS: readonly DomainId[] = [
  "demography",
  "health",
  "economics",
  "psychology",
  "sex-differences",
  "group-differences",
  "cultures",
  "energy",
  "violence",
  "education",
  "government",
];

const VERSION = 2;
const LENGTHS: Record<number, number> = { 1: 40, 2: 48 };
export const MAX_TOTAL = 200;

function checksum(bytes: Uint8Array, end: number): number {
  // CRC-8 (polynomial 0x07): detects every error burst of up to 8 bits, so
  // any single mistyped base64 character (6 bits) is always caught.
  let crc = 0;
  for (let i = 0; i < end; i++) {
    crc ^= bytes[i];
    for (let k = 0; k < 8; k++) crc = crc & 0x80 ? ((crc << 1) ^ 0x07) & 0xff : (crc << 1) & 0xff;
  }
  return crc;
}

function toBase64Url(bytes: Uint8Array): string {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(code: string): Uint8Array | null {
  if (!/^[A-Za-z0-9_-]{1,100}$/.test(code)) return null;
  try {
    const bin = atob(code.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (code.length % 4)) % 4));
    return Uint8Array.from(bin, (c) => c.charCodeAt(0));
  } catch {
    return null;
  }
}

const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Math.round(x)));

/** Encode a summary. `version` 1 exists only so tests can build old links. */
export function encodeSummary(s: Summary, version: 1 | 2 = VERSION): string {
  if (s.total < 1 || s.total > MAX_TOTAL) throw new Error(`cannot encode a test of ${s.total} questions`);
  const length = LENGTHS[version];
  const b = new Uint8Array(length);
  const u16 = (i: number, v: number) => {
    b[i] = (v >> 8) & 0xff;
    b[i + 1] = v & 0xff;
  };
  b[0] = version;
  b[1] = s.total;
  b[2] = s.correct;
  u16(3, clamp(s.chimp * 100, 0, 0xffff));
  u16(5, clamp(s.meanConfidence * 1000, 0, 1000));
  u16(7, clamp(s.brier * 10000, 0, 10000));
  V1_DOMAINS.forEach((d, i) => {
    b[9 + i * 2] = s.domains[d]?.n ?? 0;
    b[10 + i * 2] = s.domains[d]?.hits ?? 0;
  });
  s.levels.forEach((l, i) => {
    b[31 + i * 2] = l.n;
    b[32 + i * 2] = l.hits;
  });
  if (version === 2) {
    const m = s.miss ?? { scored: 0, close: 0, off: 0, far: 0, distance: 0, high: 0, low: 0 };
    b[39] = m.scored;
    b[40] = m.close;
    b[41] = m.off;
    b[42] = m.far;
    u16(43, clamp(m.distance * 100, 0, m.scored * 100));
    b[45] = m.high;
    b[46] = m.low;
  }
  b[length - 1] = checksum(b, length - 1);
  return toBase64Url(b);
}

/** Decode a result code. Returns null for anything that isn't a valid, self-consistent v1 or v2 record. */
export function decodeSummary(code: unknown): Summary | null {
  if (typeof code !== "string") return null;
  const b = fromBase64Url(code);
  if (!b || b.length < 1) return null;
  const version = b[0];
  const length = LENGTHS[version];
  if (!length || b.length !== length) return null;
  // Canonical form only (rejects variants that differ in the unused tail bits).
  if (toBase64Url(b) !== code) return null;
  if (checksum(b, length - 1) !== b[length - 1]) return null;
  const u16 = (i: number) => (b[i] << 8) | b[i + 1];
  const total = b[1];
  const correct = b[2];
  if (total < 1 || total > MAX_TOTAL || correct > total) return null;

  const pair = (i: number): LevelStat | null => (b[i + 1] <= b[i] ? { n: b[i], hits: b[i + 1] } : null);
  const domains = {} as Summary["domains"];
  let dn = 0;
  let dh = 0;
  for (let i = 0; i < V1_DOMAINS.length; i++) {
    const p = pair(9 + i * 2);
    if (!p) return null;
    domains[V1_DOMAINS[i]] = p;
    dn += p.n;
    dh += p.hits;
  }
  const levels: LevelStat[] = [];
  let ln = 0;
  let lh = 0;
  for (let i = 0; i < 4; i++) {
    const p = pair(31 + i * 2);
    if (!p) return null;
    levels.push(p);
    ln += p.n;
    lh += p.hits;
  }
  if (dn !== total || dh !== correct || ln !== total || lh !== correct) return null;

  const chimp = u16(3) / 100;
  // Every question has 2–5 options, so chance is between total/5 and total/2.
  if (chimp < total / 5 - 0.01 || chimp > total / 2 + 0.01) return null;
  const meanConfidence = u16(5) / 1000;
  const brier = u16(7) / 10000;
  if (meanConfidence > 1 || brier > 1) return null;

  const summary: Summary = { total, correct, chimp, meanConfidence, brier, domains, levels: levels as Summary["levels"] };
  if (version === 2) {
    const miss: MissSummary = { scored: b[39], close: b[40], off: b[41], far: b[42], distance: u16(43) / 100, high: b[45], low: b[46] };
    if (miss.scored > total - correct) return null;
    if (miss.close + miss.off + miss.far !== miss.scored) return null;
    if (miss.high + miss.low > miss.scored) return null;
    if (miss.distance > miss.scored) return null;
    summary.miss = miss;
  }
  return summary;
}

/** Share text: short, inviting, no answers. */
export function shareText(s: Pick<Summary, "total" | "correct" | "chimp">): string {
  return `I got ${s.correct}/${s.total} on Worldview (a chimp picking at random gets ~${Math.round(s.chimp)}). How accurate is your picture of the world?`;
}
