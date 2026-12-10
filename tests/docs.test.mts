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

test("methodology splits into sections at its ## headings", async () => {
  const { readDocSections } = await import("../lib/docs");
  const d = readDocSections("methodology.md");
  assert.ok(d);
  assert.doesNotMatch(d.intro, /<h1/);
  assert.match(d.intro, /pipeline/);
  const ids = d.sections.map((s) => s.id);
  assert.ok(ids.includes("1-generate"), ids.join(", "));
  assert.ok(ids.includes("sensitive-topics"));
  assert.ok(d.sections.every((s) => !/<h2/.test(s.html)));
});

test("the sensitive topics section describes the topics in general terms", async () => {
  const { readDocSections } = await import("../lib/docs");
  const s = readDocSections("methodology.md")?.sections.find((x) => x.id === "sensitive-topics");
  assert.ok(s);
  assert.doesNotMatch(s.html, /men and women|populations and groups|countries and cultures/i);
});
