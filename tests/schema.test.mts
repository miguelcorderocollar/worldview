import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { QuestionSchema } from "../lib/schema";

const base = JSON.parse(readFileSync(new URL("./fixtures/valid.json", import.meta.url), "utf8"));
const issues = (q: unknown) => {
  const r = QuestionSchema.safeParse(q);
  return r.success ? [] : r.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`);
};

test("valid fixture passes", () => assert.deepEqual(issues(base), []));

test("answer index must be in range", () => {
  assert.ok(issues({ ...base, answer: 3 }).some((m) => m.startsWith("answer")));
});

test("a quoted excerpt is required", () => {
  const sources = [{ ...base.sources[0], excerpt: "" }];
  assert.ok(issues({ ...base, sources }).some((m) => m.includes("excerpt")));
  assert.ok(issues({ ...base, sources: [] }).length > 0);
});

test("review_after must follow last_verified", () => {
  assert.ok(issues({ ...base, review_after: "2020-01-01" }).some((m) => m.startsWith("review_after")));
});

for (const domain of ["sex-differences", "group-differences", "cultures"]) {
  test(`${domain}: sensitive flag, strict sources, opposite error and causal_claim are required`, () => {
    const q = { ...base, domain, sources: [{ ...base.sources[0], kind: "ipcc" }] };
    const msgs = issues(q);
    for (const field of ["sensitive", "sources", "misconception.opposite", "causal_claim"]) {
      assert.ok(msgs.some((m) => m.startsWith(field)), `expected an issue on ${field}: ${msgs.join("; ")}`);
    }
    const ok = {
      ...q,
      sensitive: true,
      causal_claim: "contested",
      misconception: { ...base.misconception, opposite: "Others deny that any measured gap exists." },
      sources: [{ ...base.sources[0], kind: "meta-analysis" }],
    };
    assert.deepEqual(issues(ok), []);
  });
}

test("OWID alone is not a primary source", () => {
  const sources = [{ ...base.sources[0], kind: "owid-gapminder" }];
  assert.ok(issues({ ...base, sources }).some((m) => m.includes("underlying primary source")));
});

test("duplicate options are rejected", () => {
  assert.ok(issues({ ...base, options: ["A", "a", "B"] }).some((m) => m.startsWith("options")));
});

test("a perception survey can't be the first or only source", () => {
  const poll = { ...base.sources[0], kind: "perception-survey" };
  assert.ok(issues({ ...base, sources: [poll] }).some((m) => m.startsWith("sources.0.kind")));
  assert.deepEqual(issues({ ...base, sources: [base.sources[0], poll] }), []);
});
