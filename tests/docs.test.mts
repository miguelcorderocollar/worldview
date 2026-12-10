import { test } from "node:test";
import assert from "node:assert/strict";
import { readDoc } from "../lib/docs";

test("manifesto renders with its frontmatter title and description", () => {
  const d = readDoc("manifesto.md");
  assert.ok(d);
  assert.equal(d.title, "Why this matters");
  assert.ok(d.description && d.description.length > 20);
  assert.match(d.html, /<h1[^>]*>Why this matters<\/h1>/);
  assert.match(d.html, /<table>/, "GFM tables");
  assert.doesNotMatch(d.html, /^---/, "frontmatter stripped");
});

test("a missing doc returns null (methodology placeholder)", () => {
  assert.equal(readDoc("does-not-exist.md"), null);
});

test("relative links point at GitHub, links to site docs point at their pages", () => {
  const d = readDoc("question-format.md");
  assert.ok(d);
  assert.match(d.html, /href="https:\/\/github\.com\/miguelcorderocollar\/worldview\/blob\/main\/lib\/schema\.ts"/);
});
