import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { DOMAIN_IDS, QuestionSchema, SENSITIVE_DOMAINS, type DomainId } from "../lib/schema";
import { allocate, seededRng, selectQuestions } from "../lib/select";

type Q = { id: string; domain: DomainId };
const bankOf = (perDomain: Partial<Record<DomainId, number>> | number): Q[] =>
  DOMAIN_IDS.flatMap((d) => {
    const n = typeof perDomain === "number" ? perDomain : (perDomain[d] ?? 0);
    return Array.from({ length: n }, (_, i) => ({ id: `${d}-${i}`, domain: d }));
  });
const counts = (qs: Q[]) => Object.fromEntries(DOMAIN_IDS.map((d) => [d, qs.filter((q) => q.domain === d).length])) as Record<DomainId, number>;

for (const length of [20, 50, 100]) {
  test(`length ${length}: even across all 11 domains, pillar domains get the extra seats`, () => {
    for (let seed = 1; seed <= 20; seed++) {
      const picked = selectQuestions(bankOf(30), length, seededRng(seed));
      assert.equal(picked.length, length);
      assert.equal(new Set(picked.map((q) => q.id)).size, length, "no duplicates");
      const c = counts(picked);
      const lo = Math.floor(length / 11);
      for (const d of DOMAIN_IDS) assert.ok(c[d] === lo || c[d] === lo + 1, `${d}: ${c[d]}`);
      for (const d of SENSITIVE_DOMAINS) {
        assert.ok(c[d] >= 1, `pillar ${d} present`);
        if (length % 11 >= SENSITIVE_DOMAINS.length) assert.equal(c[d], lo + 1, `pillar ${d} gets a remainder seat`);
      }
      // pillar domains are about a quarter of every test
      const pillarShare = SENSITIVE_DOMAINS.reduce((s, d) => s + c[d], 0) / length;
      assert.ok(pillarShare >= 3 / 11 - 0.01, `pillar share ${pillarShare}`);
    }
  });
}

test("short domains: shortfall is spread over the others, nothing is dropped", () => {
  const bank = bankOf({ demography: 1, health: 0, economics: 12, psychology: 12, "sex-differences": 2, "group-differences": 12, cultures: 12, energy: 12, violence: 12, education: 12, government: 12 });
  const picked = selectQuestions(bank, 50, seededRng(7));
  assert.equal(picked.length, 50);
  const c = counts(picked);
  assert.equal(c.demography, 1, "takes all a short domain has");
  assert.equal(c.health, 0);
  assert.equal(c["sex-differences"], 2);
  const uncapped = DOMAIN_IDS.filter((d) => !["demography", "health", "sex-differences"].includes(d)).map((d) => c[d]);
  assert.ok(Math.max(...uncapped) - Math.min(...uncapped) <= 1, `even fill: ${uncapped}`);
  // 47 seats over 8 domains: 5 get 6, 3 get 5; the pillar domains with supply are among the 6s
  assert.equal(c["group-differences"], 6);
  assert.equal(c.cultures, 6);
});

test("bank smaller than the length returns the whole bank", () => {
  const bank = bankOf(1);
  assert.equal(selectQuestions(bank, 20, seededRng(1)).length, 11);
  assert.equal(selectQuestions([], 20, seededRng(1)).length, 0);
});

test("allocation sums to the length and is random only among non-pillar domains", () => {
  const avail = Object.fromEntries(DOMAIN_IDS.map((d) => [d, 100])) as Record<DomainId, number>;
  const seen = new Set<string>();
  for (let seed = 1; seed <= 30; seed++) {
    const q = allocate(avail, 15, seededRng(seed)); // 11 + 4 remainder seats
    assert.equal(Object.values(q).reduce((a, b) => a + b, 0), 15);
    for (const d of SENSITIVE_DOMAINS) assert.equal(q[d], 2, "pillar domains take remainder seats first");
    seen.add(DOMAIN_IDS.filter((d) => q[d] === 2).join());
  }
  assert.ok(seen.size > 1, "remainder seats are not always the same domains");
});

test("selection is shuffled and rarely repeats a domain back to back", () => {
  const picked = selectQuestions(bankOf(30), 50, seededRng(3));
  const repeats = picked.filter((q, i) => i > 0 && picked[i - 1].domain === q.domain).length;
  assert.equal(repeats, 0);
  const first11 = new Set(picked.slice(0, 11).map((q) => q.domain));
  assert.ok(first11.size > 5);
});

test("sample fixture bank is valid and covers all 11 domains", () => {
  const dir = new URL("./fixtures/sample-bank/", import.meta.url).pathname;
  const domains = new Set<string>();
  let n = 0;
  for (const d of readdirSync(dir)) {
    for (const f of readdirSync(join(dir, d))) {
      const parsed = QuestionSchema.safeParse(JSON.parse(readFileSync(join(dir, d, f), "utf8")));
      assert.ok(parsed.success, `${d}/${f}: ${parsed.success ? "" : parsed.error.message}`);
      assert.equal(parsed.data.domain, d);
      assert.match(parsed.data.prompt, /^Sample question/);
      domains.add(d);
      n++;
    }
  }
  assert.equal(domains.size, 11);
  assert.ok(n >= 20);
});
