import { test } from "node:test";
import assert from "node:assert/strict";
import { DOMAIN_IDS } from "../lib/schema";
import type { Miss } from "../lib/miss";
import { summarize, type AnswerRecord, type ConfidenceLevel } from "../lib/scoring";
import { decodeSummary, encodeSummary } from "../lib/share-code";
import { seededRng } from "../lib/select";

const MISSES: Miss[] = [
  { label: "close", steps: 1, distance: 1 / 3, direction: "high" },
  { label: "off", steps: 2, distance: 0.5, direction: "low" },
  { label: "far", steps: 3, distance: 1 },
  { label: "far", steps: 1, distance: 0.25, direction: "low" },
  { label: "missed" },
];

function randomAnswers(n: number, seed: number): AnswerRecord[] {
  const rng = seededRng(seed);
  return Array.from({ length: n }, () => {
    const correct = rng() < 0.6;
    return {
      domain: DOMAIN_IDS[Math.floor(rng() * DOMAIN_IDS.length)],
      optionCount: 2 + Math.floor(rng() * 4),
      correct,
      confidence: Math.floor(rng() * 4) as ConfidenceLevel,
      miss: correct ? undefined : MISSES[Math.floor(rng() * MISSES.length)],
    };
  });
}

for (const n of [1, 20, 50, 100, 200]) {
  test(`round-trip, ${n} questions`, () => {
    for (let seed = 1; seed <= 25; seed++) {
      const s = summarize(randomAnswers(n, seed));
      const code = encodeSummary(s);
      assert.match(code, /^[A-Za-z0-9_-]+$/, "URL-safe");
      assert.ok(code.length <= 64, `short: ${code.length}`);
      const d = decodeSummary(code);
      assert.ok(d, "decodes");
      assert.equal(d.total, s.total);
      assert.equal(d.correct, s.correct);
      assert.deepEqual(d.domains, s.domains);
      assert.deepEqual(d.levels, s.levels);
      assert.ok(Math.abs(d.chimp - s.chimp) <= 0.005 + 1e-9);
      assert.ok(Math.abs(d.meanConfidence - s.meanConfidence) <= 0.0005 + 1e-9);
      assert.ok(Math.abs(d.brier - s.brier) <= 0.00005 + 1e-9);
      assert.ok(d.miss && s.miss);
      assert.deepEqual({ ...d.miss, distance: 0 }, { ...s.miss, distance: 0 });
      assert.ok(Math.abs(d.miss.distance - s.miss.distance) <= 0.005 + 1e-9);
    }
  });
}

test("old v1 links keep decoding, without miss size", () => {
  // Made by the v1 encoder on main before #18; must decode forever.
  const v1 = "AQUDAKIC0A_IAAACAQIBAAAAAAAAAQEAAAAAAAAAAAEBAQABAQIBKA";
  const d = decodeSummary(v1);
  assert.ok(d);
  assert.equal(d.total, 5);
  assert.equal(d.correct, 3);
  assert.equal(d.miss, undefined);
  assert.deepEqual(d.levels, [{ n: 1, hits: 1 }, { n: 1, hits: 0 }, { n: 1, hits: 1 }, { n: 2, hits: 1 }]);
  // And v1 records built today round-trip the same way.
  for (let seed = 1; seed <= 10; seed++) {
    const s = summarize(randomAnswers(30, seed));
    const code = encodeSummary(s, 1);
    assert.equal(code.length, 54);
    const back = decodeSummary(code);
    assert.ok(back);
    assert.equal(back.correct, s.correct);
    assert.equal(back.miss, undefined);
  }
});

test("new links are v2 and carry miss size", () => {
  const s = summarize(randomAnswers(20, 3));
  const code = encodeSummary(s);
  assert.match(code, /^A[g-v]/, "version byte 2");
  assert.equal(code.length, 64);
});

test("rejects v2 records whose miss counts don't add up", () => {
  const s = summarize(randomAnswers(20, 4));
  const m = s.miss!;
  const bad = [
    { ...m, close: m.close + 1 }, // parts ≠ scored
    { ...m, scored: s.total - s.correct + 1, close: m.close + (s.total - s.correct + 1 - m.scored) }, // more than the misses
    { ...m, high: m.scored, low: 1 }, // more directions than misses
  ];
  for (const miss of bad) assert.equal(decodeSummary(encodeSummary({ ...s, miss })), null, JSON.stringify(miss));
});

test("garbage and tampered codes decode to null, never throw", () => {
  const good = encodeSummary(summarize(randomAnswers(20, 1)));
  const bad: unknown[] = [
    undefined, null, 42, {}, "", "x", "!!!!", "%E0%A4%A", "a".repeat(5000), "../../etc/passwd",
    good.slice(0, -1), good + "A", good.slice(1), "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
    encodeSummary(summarize(randomAnswers(20, 1)), 1).slice(0, -1), // truncated v1
    "Aw" + good.slice(2), // unknown version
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
