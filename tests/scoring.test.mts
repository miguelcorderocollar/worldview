import { test } from "node:test";
import assert from "node:assert/strict";
import { accuracy, calibrationVerdict, overconfidence, summarize, type AnswerRecord } from "../lib/scoring";

const close = (a: number, b: number, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} ≈ ${b}`);

const answers: AnswerRecord[] = [
  { domain: "health", optionCount: 3, correct: true, confidence: 3 }, // certain, right
  { domain: "health", optionCount: 3, correct: false, confidence: 3 }, // certain, wrong
  { domain: "cultures", optionCount: 4, correct: true, confidence: 2 }, // 80%, right
  { domain: "economics", optionCount: 2, correct: false, confidence: 1 }, // 60%, wrong
  { domain: "economics", optionCount: 5, correct: true, confidence: 0 }, // guess (20%), right
];

test("accuracy and chimp baseline", () => {
  const s = summarize(answers);
  assert.equal(s.total, 5);
  assert.equal(s.correct, 3);
  close(accuracy(s), 0.6);
  close(s.chimp, 1 / 3 + 1 / 3 + 1 / 4 + 1 / 2 + 1 / 5);
});

test("Brier score uses 0.99 for certain and 1/options for guessing", () => {
  const s = summarize(answers);
  const expected = ((0.99 - 1) ** 2 + (0.99 - 0) ** 2 + (0.8 - 1) ** 2 + (0.6 - 0) ** 2 + (0.2 - 1) ** 2) / 5;
  close(s.brier, expected);
});

test("calibration buckets, mean confidence and overconfidence", () => {
  const s = summarize(answers);
  assert.deepEqual(s.levels, [
    { n: 1, hits: 1 },
    { n: 1, hits: 0 },
    { n: 1, hits: 1 },
    { n: 2, hits: 1 },
  ]);
  close(s.meanConfidence, (1 + 1 + 0.8 + 0.6 + 0.2) / 5);
  assert.equal(overconfidence(s), 12); // 72% stated − 60% right
  assert.equal(calibrationVerdict(12), "Overconfident");
  assert.equal(calibrationVerdict(-2), "Well calibrated");
});

test("per-domain breakdown", () => {
  const s = summarize(answers);
  assert.deepEqual(s.domains.health, { n: 2, hits: 1 });
  assert.deepEqual(s.domains.economics, { n: 2, hits: 1 });
  assert.deepEqual(s.domains.cultures, { n: 1, hits: 1 });
  assert.deepEqual(s.domains.energy, { n: 0, hits: 0 });
});

test("empty input does not divide by zero", () => {
  const s = summarize([]);
  assert.equal(s.brier, 0);
  assert.equal(accuracy(s), 0);
});
