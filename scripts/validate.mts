/**
 * Validate every question in content/questions and build the bundled bank.
 *
 *   pnpm validate            schema + consistency checks, stale-date warnings
 *   pnpm validate --links    also check that every source URL responds
 *   pnpm validate --write    also write lib/generated/bank.json (used by the site)
 *
 * WORLDVIEW_SAMPLE_BANK=1 reads the fake fixture bank in
 * tests/fixtures/sample-bank instead of content/questions, for local
 * development and previews of the site while the real bank is small. It is
 * refused on Vercel production builds, and the site shows a banner when the
 * sample bank is in use.
 *
 * Exits non-zero on any error. Stale dates and unreachable links that answer
 * with 401/403/429 (bot protection) are warnings, not errors.
 */
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, join, relative } from "node:path";
import { DOMAIN_IDS, QuestionSchema, type ClientQuestion, type Question } from "../lib/schema";

const ROOT = join(dirname(new URL(import.meta.url).pathname), "..");
const SAMPLE = process.env.WORLDVIEW_SAMPLE_BANK === "1";
if (SAMPLE && process.env.VERCEL_ENV === "production") {
  console.error("error WORLDVIEW_SAMPLE_BANK=1 is not allowed in production builds");
  process.exit(1);
}
const QUESTIONS_DIR = SAMPLE ? join(ROOT, "tests", "fixtures", "sample-bank") : join(ROOT, "content", "questions");
if (SAMPLE) console.warn("warn  using the SAMPLE bank (tests/fixtures/sample-bank): fake questions, never ship");
const OUT = join(ROOT, "lib", "generated", "bank.json");
const OUT_FULL = join(ROOT, "lib", "generated", "questions-full.json");

const args = new Set(process.argv.slice(2));
const errors: string[] = [];
const warnings: string[] = [];

function walk(dir: string): string[] {
  let out: string[] = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out = out.concat(walk(p));
    else if (name.endsWith(".json")) out.push(p);
  }
  return out;
}

const files = walk(QUESTIONS_DIR).sort();
const questions: Question[] = [];
const ids = new Map<string, string>();
const today = new Date().toISOString().slice(0, 10);

for (const file of files) {
  const rel = relative(ROOT, file);
  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(file, "utf8"));
  } catch (e) {
    errors.push(`${rel}: invalid JSON (${(e as Error).message})`);
    continue;
  }
  const parsed = QuestionSchema.safeParse(raw);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      errors.push(`${rel}: ${issue.path.join(".") || "(root)"}: ${issue.message}`);
    }
    continue;
  }
  const q = parsed.data;
  if (basename(file, ".json") !== q.id) errors.push(`${rel}: file name must equal id "${q.id}"`);
  if (basename(dirname(file)) !== q.domain) errors.push(`${rel}: must live in content/questions/${q.domain}/`);
  if (ids.has(q.id)) errors.push(`${rel}: duplicate id (also in ${ids.get(q.id)})`);
  ids.set(q.id, rel);
  if (q.review_after <= today) warnings.push(`${rel}: stale, review_after ${q.review_after} has passed`);
  const words = q.prompt.trim().split(/\s+/).length;
  if (words > 45) warnings.push(`${rel}: prompt is ${words} words; aim for under 35 (docs/question-guide.md §3)`);
  if (q.last_verified > today) errors.push(`${rel}: last_verified ${q.last_verified} is in the future`);
  questions.push(q);
}

async function checkLinks() {
  const urls = new Map<string, string[]>();
  for (const q of questions) for (const s of q.sources) urls.set(s.url, [...(urls.get(s.url) ?? []), q.id]);
  const entries = [...urls.entries()];
  const limit = 6;
  let i = 0;
  async function worker() {
    while (i < entries.length) {
      const [url, qids] = entries[i++];
      try {
        const ctrl = new AbortController();
        const t = setTimeout(() => ctrl.abort(), 20000);
        let res = await fetch(url, { method: "HEAD", redirect: "follow", signal: ctrl.signal, headers: { "user-agent": "Mozilla/5.0 (worldview link check)" } });
        if (res.status >= 400) res = await fetch(url, { method: "GET", redirect: "follow", signal: ctrl.signal, headers: { "user-agent": "Mozilla/5.0 (worldview link check)" } });
        clearTimeout(t);
        if ([401, 403, 429].includes(res.status)) warnings.push(`link ${url} answered ${res.status} (bot protection?) [${qids.join(", ")}]`);
        else if (res.status >= 400) errors.push(`link ${url} answered ${res.status} [${qids.join(", ")}]`);
      } catch (e) {
        warnings.push(`link ${url} failed: ${(e as Error).message} [${qids.join(", ")}]`);
      }
    }
  }
  await Promise.all(Array.from({ length: limit }, worker));
}

if (args.has("--links")) await checkLinks();

for (const w of warnings) console.warn(`warn  ${w}`);
for (const e of errors) console.error(`error ${e}`);

const byDomain = Object.fromEntries(DOMAIN_IDS.map((d) => [d, questions.filter((q) => q.domain === d).length]));
console.log(`\n${questions.length} valid question(s) in ${files.length} file(s): ${JSON.stringify(byDomain)}`);
console.log(`${errors.length} error(s), ${warnings.length} warning(s)`);

if (errors.length) process.exit(1);

if (args.has("--write")) {
  const shipped = questions.filter((q) => q.status !== "draft");
  const client: ClientQuestion[] = shipped.map((q) => ({
    id: q.id,
    domain: q.domain,
    type: q.type,
    prompt: q.prompt,
    options: q.options,
    answer: q.answer,
    figure: q.figure,
    figure_year: q.figure_year,
    explanation: q.explanation,
    misconception: q.misconception,
    causal_claim: q.causal_claim,
    source: { title: q.sources[0].title, publisher: q.sources[0].publisher, url: q.sources[0].url, year: q.sources[0].year },
  }));
  mkdirSync(dirname(OUT), { recursive: true });
  writeFileSync(OUT, JSON.stringify({ generated: today, sample: SAMPLE, questions: client }));
  writeFileSync(OUT_FULL, JSON.stringify({ generated: today, sample: SAMPLE, questions: shipped }));
  console.log(`wrote ${relative(ROOT, OUT)} and ${relative(ROOT, OUT_FULL)} with ${client.length} question(s)`);
}
