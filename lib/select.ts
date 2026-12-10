import { DOMAIN_IDS, SENSITIVE_DOMAINS, type DomainId } from "./domains";

export type Rng = () => number;

/** Small seedable PRNG (mulberry32) so tests are deterministic. */
export function seededRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle<T>(items: readonly T[], rng: Rng = Math.random): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * How many questions to take from each domain.
 *
 * Every domain gets an equal share of `length`. When `length` isn't a
 * multiple of the number of domains, the leftover seats (largest remainder;
 * all remainders are equal) go to the sensitive pillar domains first (issue
 * #10), then to the other domains in random order. When a domain has fewer
 * questions than its share, the shortfall is spread evenly over the domains
 * that still have questions, again pillar domains first. A domain is never
 * emptied to fill another one: the result differs by at most one between
 * any two domains that aren't capped by their size.
 */
export function allocate(available: Record<DomainId, number>, length: number, rng: Rng = Math.random): Record<DomainId, number> {
  const quota = Object.fromEntries(DOMAIN_IDS.map((d) => [d, 0])) as Record<DomainId, number>;
  const pillar = DOMAIN_IDS.filter((d) => SENSITIVE_DOMAINS.includes(d));
  const order = [...pillar, ...shuffle(DOMAIN_IDS.filter((d) => !SENSITIVE_DOMAINS.includes(d)), rng)];
  const total = DOMAIN_IDS.reduce((s, d) => s + (available[d] ?? 0), 0);
  let remaining = Math.min(length, total);
  // Round-robin seat filling: equivalent to an even split with
  // largest-remainder rounding, capped by each domain's supply.
  while (remaining > 0) {
    let progressed = false;
    for (const d of order) {
      if (remaining === 0) break;
      if (quota[d] < (available[d] ?? 0)) {
        quota[d]++;
        remaining--;
        progressed = true;
      }
    }
    if (!progressed) break;
  }
  return quota;
}

/** Pick a stratified, shuffled test of `length` questions from the bank. */
export function selectQuestions<Q extends { id: string; domain: DomainId }>(bank: readonly Q[], length: number, rng: Rng = Math.random): Q[] {
  const byDomain = Object.fromEntries(DOMAIN_IDS.map((d) => [d, [] as Q[]])) as Record<DomainId, Q[]>;
  for (const q of bank) byDomain[q.domain]?.push(q);
  const available = Object.fromEntries(DOMAIN_IDS.map((d) => [d, byDomain[d].length])) as Record<DomainId, number>;
  const quota = allocate(available, length, rng);
  const picked = DOMAIN_IDS.flatMap((d) => shuffle(byDomain[d], rng).slice(0, quota[d]));
  return spreadDomains(shuffle(picked, rng));
}

/**
 * Reorder so the same domain rarely appears twice in a row (a light touch:
 * swap a repeat with the next question from a different domain).
 */
function spreadDomains<Q extends { domain: DomainId }>(qs: Q[]): Q[] {
  const a = [...qs];
  for (let i = 1; i < a.length; i++) {
    if (a[i].domain !== a[i - 1].domain) continue;
    const j = a.findIndex((q, k) => k > i && q.domain !== a[i - 1].domain);
    if (j > 0) [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
