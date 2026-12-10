import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describeMiss, missFor, parseOption, parseOptions, scaleOf, type Parsed, type ScaleQuestion } from "../lib/miss";

const p = (unit: Parsed["unit"], value: number, precision: Parsed["precision"] = "exact") => ({ unit, value, precision });
const near = (a: Parsed | "neutral" | null, b: Parsed, msg: string) => {
  assert.ok(a && a !== "neutral", `${msg}: parsed`);
  assert.equal(a.unit, b.unit, `${msg}: unit`);
  assert.equal(a.precision, b.precision, `${msg}: precision`);
  assert.ok(Math.abs(a.value - b.value) < 0.01, `${msg}: ${a.value} ≈ ${b.value}`);
};

test("parses every option form in the bank", () => {
  const cases: [string, Parsed][] = [
    ["About 10%", p("pct", 10)],
    ["Less than 2%", p("pct", 2, "bound")],
    ["Under 3%", p("pct", 3, "bound")],
    ["Over 99%", p("pct", 99, "bound")],
    ["10% to 19%", p("pct", 14.5)],
    ["About 1 in 20", p("pct", 5)],
    ["About one in four", p("pct", 25)],
    ["About 9 in 10 or more", p("pct", 90, "bound")],
    ["About half", p("pct", 50)],
    ["A little over half", p("pct", 50, "bound")],
    ["More than half", p("pct", 50, "bound")],
    ["About a quarter", p("pct", 25)],
    ["About 1 in 6 (18%)", p("pct", 100 / 6)],
    ["Almost none (under 2%)", p("pct", 2, "bound")],
    ["About half (no difference)", p("pct", 50)],
    ["About 11% (little change)", p("pct", 11)],
    ["About 4x", p("x", 4)],
    ["About double", p("x", 2)],
    ["About six times as large", p("x", 6)],
    ["Coal causes about 3 times as many deaths", p("x", 3)],
    ["Coal causes more than 100 times as many deaths", p("x", 100, "bound")],
    ["Road crashes kill about 2–3 times as many", p("x", 2.5)],
    ["About 1.5 times as much", p("x", 1.5)],
    ["Fallen by about 60%", p("change", -60)],
    ["Fallen by about a quarter", p("change", -25)],
    ["It has fallen by more than half", p("change", -50, "bound")],
    ["It is lower by about half or more", p("change", -50, "bound")],
    ["It has almost halved", p("change", -50)],
    ["Halved", p("change", -50)],
    ["It has risen", p("change", 0.001, "sign")],
    ["It fell clearly", p("change", -0.001, "sign")],
    ["Risen by more than 20%", p("change", 20, "bound")],
    ["About 20% cheaper", p("change", -20)],
    ["About 80% below the peak", p("change", -80)],
    ["At or above the peak", p("change", 0, "bound")],
    ["About 30 percentage points lower", p("pp", -30)],
    ["Fell by about 4 percentage points", p("pp", -4)],
    ["Large (d about 0.8)", p("sd", 0.8)],
    ["Essentially zero (d below 0.1)", p("sd", 0.1, "bound")],
    ["About 2.3", p("n:", 2.3)],
    ["Still over 6", p("n:", 6, "bound")],
    ["About 60 years", p("n:year", 60)],
    ["Under 1 year", p("n:year", 1, "bound")],
    ["About 1.2 million", p("n:", 1.2e6)],
    ["About 120,000", p("n:", 120000)],
    ["About 0.2 billion", p("n:", 2e8)],
    ["About 8 mm per year", p("n:mm per year", 8)],
    ["About the same, around 1 mm per year", p("n:mm per year", 1)],
    ["About 0.8 points, as in the original", p("n:point", 0.8)],
    ["About 0.8 (men well ahead)", p("n:", 0.8)],
  ];
  for (const [s, want] of cases) near(parseOption(s), want, s);
  for (const s of ["About the same", "Barely changed", "Roughly unchanged", "It is about the same", "Stayed about the same", "It stayed flat"]) {
    assert.equal(parseOption(s), "neutral", s);
  }
});

test("refuses what it does not understand", () => {
  for (const s of [
    "Children under 5",
    "Social Security",
    "About a full school year",
    "Recipients work noticeably less",
    "It will peak at about 9 billion around 2050",
    "Fallen from about half to a third",
    "Less than half the peak rate",
    "About a fifth to two-fifths",
    "Road crashes kill far fewer people than homicide",
    "A large net cost, worse than -3% of GDP",
    "It fell by about 3 points per decade",
  ]) {
    assert.equal(parseOption(s), null, s);
  }
  // Mixed units or an unknown option sink the whole question.
  assert.equal(parseOptions(["About 10%", "About 4x"]), null);
  assert.equal(parseOptions(["About 10%", "About a full school year"]), null);
  // "About the same" only means something next to multiples, changes or points.
  assert.equal(parseOptions(["About the same", "About 10%"]), null);
});

const q = (type: ScaleQuestion["type"], options: string[], answer: number, figure = ""): ScaleQuestion => ({ type, options, answer, figure });

test("steps, labels and ratios on a numeric scale", () => {
  const s = scaleOf(q("level", ["About 1%", "About 4%", "About 10%", "About 20%"], 1, "3.7% of the world population, 304 million people (2024)"));
  assert.equal(s.kind, "values");
  assert.equal(s.truth?.value, 3.7, "truth from the figure");
  assert.deepEqual(missFor(s, 1, 1), { label: "right", steps: 0, distance: 0 });
  const far = missFor(s, 1, 3);
  assert.equal(far.label, "off"); // 2 of 3 steps
  assert.equal(far.direction, "high");
  assert.equal(far.detail, "about 5x too high");
  const top = missFor(s, 1, 0);
  assert.equal(top.direction, "low");
  assert.equal(top.detail, "about 4x too low");
  assert.equal(top.label, "off", "4x is never close, even one step away");
  assert.equal(describeMiss(far), "Off: 2 options away, about 5x too high.");
});

test("an order of magnitude is always far off", () => {
  const s = scaleOf(q("comparison", ["About the same", "Coal causes about 3 times as many deaths", "Coal causes about 10 times as many deaths", "Coal causes more than 100 times as many deaths"], 3));
  const m = missFor(s, 3, 2);
  assert.equal(m.steps, 1);
  assert.equal(m.label, "far");
  assert.equal(m.detail, "at least 10x too low");
});

test("options out of magnitude order are ranked by value", () => {
  const s = scaleOf(q("trend", ["Barely changed", "Fallen by about 40%", "Fallen by about 70%", "Risen by about 40%"], 1));
  assert.deepEqual(s.ranks, [2, 1, 0, 3]);
  const m = missFor(s, 1, 3);
  assert.equal(m.steps, 2);
  assert.equal(m.direction, "high");
  assert.equal(m.detail, "wrong direction");
  assert.equal(missFor(s, 1, 2).detail, "overestimated the fall by about 30 points");
  assert.equal(missFor(s, 1, 0).detail, "it fell about 40%");
});

test("small gaps are points or units, not ratios", () => {
  const s = scaleOf(q("level", ["About 60 years", "About 67 years", "About 73 years", "About 80 years"], 2, "73.3 years (2024, both sexes)"));
  assert.equal(missFor(s, 2, 3).detail, "about 6.7 years too high");
  const pct = scaleOf(q("level", ["About 20%", "About 40%", "About 60%", "About 85%"], 3));
  assert.equal(missFor(pct, 3, 1).detail, "about 45 points too low");
  assert.equal(missFor(pct, 3, 1).label, "off");
  assert.equal(missFor(pct, 3, 0).label, "far");
});

test("unparsed level and trend questions fall back to option order, comparisons to no scale", () => {
  const order = scaleOf(q("trend", ["Recipients work noticeably less", "No reduction on average", "Recipients work far more"], 1));
  assert.equal(order.kind, "order");
  const m = missFor(order, 1, 0);
  assert.equal(m.label, "close");
  assert.equal(m.direction, undefined, "no direction without numbers");
  const none = scaleOf(q("comparison", ["Children under 5", "People aged 65 and over"], 1));
  assert.equal(none.kind, "none");
  assert.deepEqual(missFor(none, 1, 0), { label: "missed" });
});

function bankQuestions(): (ScaleQuestion & { id: string })[] {
  const out: (ScaleQuestion & { id: string })[] = [];
  const walk = (d: string) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      if (e.isDirectory()) walk(join(d, e.name));
      else if (e.name.endsWith(".json")) out.push(JSON.parse(readFileSync(join(d, e.name), "utf8")));
    }
  };
  walk(join(import.meta.dirname, "..", "content", "questions"));
  walk(join(import.meta.dirname, "fixtures", "sample-bank"));
  return out;
}

test("every question and option in the real bank gives a sane miss", () => {
  const qs = bankQuestions();
  assert.ok(qs.length > 0);
  for (const question of qs) {
    for (const o of question.options) {
      const parsed = parseOption(o);
      if (parsed && parsed !== "neutral") {
        assert.ok(Number.isFinite(parsed.value), `${question.id}: ${o}`);
        if (parsed.unit === "pct") assert.ok(parsed.value >= 0, `${question.id}: ${o}`);
      }
    }
    const s = scaleOf(question);
    if (s.kind !== "none") assert.deepEqual([...s.ranks!].sort((a, b) => a - b), question.options.map((_, i) => i), `${question.id}: ranks`);
    if (s.truth) {
      // The truth falls nearer the answer than any other option.
      const a = s.values![question.answer].value;
      for (const [i, v] of s.values!.entries()) if (i !== question.answer) assert.ok(Math.abs(s.truth.value - a) < Math.abs(s.truth.value - v.value), `${question.id}: truth`);
    }
    for (let c = 0; c < question.options.length; c++) {
      if (c === question.answer) continue;
      const m = missFor(s, question.answer, c);
      assert.notEqual(m.label, "right");
      if (s.kind === "none") continue;
      assert.ok(m.distance! > 0 && m.distance! <= 1, `${question.id}: distance`);
      if (m.direction && m.detail) assert.ok(!m.detail.includes(m.direction === "high" ? "too low" : "too high"), `${question.id}: ${m.detail}`);
      assert.match(describeMiss(m), /^(Close|Off|Far off): /);
    }
  }
});
