import { test } from "node:test";
import assert from "node:assert/strict";
import { REPORT_URL_MAX, reportIssueUrl } from "../lib/report";

const REPO = "https://github.com/example/repo";
const q = {
  id: "extreme-poverty-share",
  prompt: "What share of people live in extreme poverty? (<$3/day & falling #1)",
  options: ["About 9%", "About 25%", "About 50%"],
  answer: 0,
  figure: "8.5% of the world population",
  figure_year: 2024,
  sources: [{ url: "https://example.org/report?a=1&b=2#t1", publisher: "World Bank" }],
};

test("builds a new-issue URL with title, label and an encoded body", () => {
  const url = new URL(reportIssueUrl(REPO, q));
  assert.equal(url.origin + url.pathname, `${REPO}/issues/new`);
  assert.equal(url.searchParams.get("title"), "Question: extreme-poverty-share");
  assert.equal(url.searchParams.get("labels"), "question");
  const body = url.searchParams.get("body") ?? "";
  assert.match(body, /`extreme-poverty-share`/);
  assert.ok(body.includes(q.prompt), "special characters survive the round trip");
  assert.match(body, /1\. About 9% \*\*\(answer\)\*\*/);
  assert.doesNotMatch(body, /About 25% \*\*\(answer\)/);
  assert.ok(body.includes("8.5% of the world population (2024)"));
  assert.ok(body.includes("- https://example.org/report?a=1&b=2#t1"));
  for (const h of ["### What's wrong?", "### Better source (link + quote)", "### Anything else"]) assert.ok(body.includes(h), h);
  // Raw characters that would break the query string are encoded.
  const raw = reportIssueUrl(REPO, q);
  assert.equal(raw.split("#").length, 1);
  assert.equal(raw.split("?").length, 2);
  assert.doesNotMatch(raw, / /);
});

test("long fields are truncated to keep the URL under the cap", () => {
  const huge = {
    ...q,
    prompt: "Ünïcode 😀 prompt ".repeat(400),
    options: Array.from({ length: 5 }, (_, i) => `Option ${i} `.repeat(200)),
    figure: "f".repeat(3000),
    sources: Array.from({ length: 12 }, (_, i) => ({ url: `https://example.org/${i}/${"x".repeat(900)}` })),
  };
  const raw = reportIssueUrl(REPO, huge);
  assert.ok(raw.length <= REPORT_URL_MAX, `length ${raw.length}`);
  const body = new URL(raw).searchParams.get("body") ?? "";
  assert.match(body, /extreme-poverty-share/, "the id is never dropped");
  assert.match(body, /…/, "truncation is marked");
  assert.match(body, /### What's wrong\?/);
});

test("short questions are not truncated", () => {
  const body = new URL(reportIssueUrl(REPO, q)).searchParams.get("body") ?? "";
  assert.doesNotMatch(body, /…/);
});

test("a tiny cap still returns a valid URL", () => {
  const raw = reportIssueUrl(REPO, q, 300);
  assert.ok(raw.length <= 300);
  assert.ok(new URL(raw));
});
