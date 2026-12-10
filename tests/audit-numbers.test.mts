import { test } from "node:test";
import assert from "node:assert/strict";
import { auditNumbers, tokens } from "../lib/audit-numbers";

const ns = (s: string) => tokens(s).map((t) => t.n);

test("tokenizer keeps grouped numbers and decimals whole", () => {
  assert.deepEqual(ns("1,234,567 and 1,234.56"), ["1234567", "1234.56"]);
  assert.deepEqual(ns("120 vs 12"), ["120", "12"]);
  assert.deepEqual(ns("120,12"), ["120", "12"]);
  assert.deepEqual(ns("d = .05; 0.50; +3; −0.28"), ["0.05", "0.5", "3", "-0.28"]);
});

test("signs stay distinct", () => {
  assert.notEqual(ns("−12%")[0], ns("12%")[0]);
  assert.deepEqual(ns("−$12 and fell by−12% and $  4"), ["-12", "-12", "4"]);
});

test("filter skips bare years and small counts, keeps units", () => {
  assert.deepEqual(auditNumbers("In 2024, 3 options; 3% of 5 per 100,000; $4 and 2,000 people"), ["3", "5", "100000", "4", "2000"]);
  assert.deepEqual(auditNumbers("rated 5.0 out of 10"), ["5"]);
  assert.deepEqual(auditNumbers("between 1990 and 2024"), []);
  assert.deepEqual(auditNumbers("about 4  percent"), ["4"]);
  assert.deepEqual(auditNumbers("$  4 and 10–20% and 3:1"), ["4", "10", "20", "3"]);
});
