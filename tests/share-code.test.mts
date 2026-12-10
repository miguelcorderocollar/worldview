import { test } from "node:test";
import assert from "node:assert/strict";
import { DOMAIN_IDS } from "../lib/schema";
import { summarize, type AnswerRecord, type ConfidenceLevel } from "../lib/scoring";
import { decodeSummary, encodeSummary } from "../lib/share-code";
import { seededRng } from "../lib/select";

function randomAnswers(n: number, seed: number): AnswerRecord[] {
  const rng = seededRng(seed);
  return Array.from({ length: n }, () => ({
    domain: DOMAIN_IDS[Math.floor(rng() * DOMAIN_IDS.length)],
    optionCount: 2 + Math.floor(rng() * 4),
    correct: rng() < 0.6,
    confidence: Math.floor(rng() * 4) as ConfidenceLevel,
  }));
}

for (const n of [1, 20, 50, 100, 200]) {
  test(`round-trip, ${n} questions`, () => {
    for (let seed = 1; seed <= 25; seed++) {
      const s = summarize(randomAnswers(n, seed));
      const code = encodeSummary(s);
      assert.match(code, /^[A-Za-z0-9_-]+$/, "URL-safe");
      assert.ok(code.length <= 56, `short: ${code.length}`);
      const d = decodeSummary(code);
      assert.ok(d, "decodes");
      assert.equal(d.total, s.total);
      assert.equal(d.correct, s.correct);
      assert.deepEqual(d.domains, s.domains);
      assert.deepEqual(d.levels, s.levels);
      assert.ok(Math.abs(d.chimp - s.chimp) <= 0.005 + 1e-9);
      assert.ok(Math.abs(d.meanConfidence - s.meanConfidence) <= 0.0005 + 1e-9);
      assert.ok(Math.abs(d.brier - s.brier) <= 0.00005 + 1e-9);
    }
  });
}

test("garbage and tampered codes decode to null, never throw", () => {
  const good = encodeSummary(summarize(randomAnswers(20, 1)));
  const bad: unknown[] = [
    undefined, null, 42, {}, "", "x", "!!!!", "%E0%A4%A", "a".repeat(5000), "../../etc/passwd",
    good.slice(0, -1), good + "A", good.slice(1), "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
  ];
  // flip each character once
  for (let i = 0; i < good.length; i++) {
    const c = good[i] === "A" ? "B" : "A";
    bad.push(good.slice(0, i) + c + good.slice(i + 1));
  }
  for (const code of bad) {
    assert.doesNotThrow(() => decodeSummary(code));
    assert.equal(decodeSummary(code), null, `rejects ${String(code).slice(0, 60)}`);
  }
  // fuzz
  const rng = seededRng(99);
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
  for (let i = 0; i < 2000; i++) {
    const len = Math.floor(rng() * 70);
    const code = Array.from({ length: len }, () => alphabet[Math.floor(rng() * 64)]).join("");
    assert.doesNotThrow(() => decodeSummary(code));
  }
});

test("rejects internally inconsistent records even with a valid checksum", () => {
  // Build a record whose domain totals do not add up by encoding a doctored summary.
  const s = summarize(randomAnswers(20, 2));
  const doctored = { ...s, correct: Math.min(s.total, s.correct + 1) };
  assert.equal(decodeSummary(encodeSummary(doctored)), null);
});
