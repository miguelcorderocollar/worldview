import type { Question } from "./schema";

/** GitHub starts rejecting very long issue URLs around 8 KB; stay well under. */
export const REPORT_URL_MAX = 7500;

type ReportFields = Pick<Question, "id" | "prompt" | "options" | "answer" | "figure" | "figure_year"> & {
  sources: { url: string; publisher?: string }[];
};

/** Field-length steps tried in order until the encoded URL fits. */
const LIMITS = [Infinity, 400, 200, 120, 60, 30];

function cut(s: string, max: number): string {
  if (s.length <= max) return s;
  // Don't split a surrogate pair: encodeURIComponent throws on a lone one.
  let end = Math.max(0, max - 1);
  if (/[\uD800-\uDBFF]/.test(s[end - 1] ?? "")) end -= 1;
  return s.slice(0, end).trimEnd() + "…";
}

function body(q: ReportFields, max: number, maxSources: number): string {
  const options = q.options.map((o, i) => `${i + 1}. ${cut(o, max)}${i === q.answer ? " **(answer)**" : ""}`);
  const sources = q.sources.slice(0, maxSources).map((s) => `- ${cut(s.url, Math.max(max, 120))}`);
  if (q.sources.length > maxSources) sources.push(`- …and ${q.sources.length - maxSources} more`);
  return [
    `**Question id:** \`${q.id}\``,
    "",
    `**Prompt:** ${cut(q.prompt, max)}`,
    "",
    "**Options:**",
    ...options,
    "",
    `**Figure:** ${cut(q.figure, max)} (${q.figure_year})`,
    "",
    "**Sources:**",
    ...sources,
    "",
    "### What's wrong?",
    "",
    "<!-- e.g. the answer, the figure, the wording, a broken link -->",
    "",
    "### Better source (link + quote)",
    "",
    "",
    "### Anything else",
    "",
  ].join("\n");
}

/**
 * A link that opens a new GitHub issue pre-filled with the question, labelled
 * `question`. No backend: everything travels in the query string, so the long
 * fields are shortened until the URL is under `REPORT_URL_MAX` characters.
 */
export function reportIssueUrl(repoUrl: string, q: ReportFields, maxLength = REPORT_URL_MAX): string {
  const base = `${repoUrl}/issues/new`;
  const build = (b: string) =>
    `${base}?title=${encodeURIComponent(`Question: ${q.id}`)}&labels=question&body=${encodeURIComponent(b)}`;
  for (const maxSources of [Infinity, 3, 1]) {
    for (const max of LIMITS) {
      const url = build(body(q, max, maxSources));
      if (url.length <= maxLength) return url;
    }
  }
  // Last resort: drop body characters from the end until it fits.
  let b = body(q, 30, 1);
  while (b.length > 1 && build(b).length > maxLength) b = cut(b, Math.floor(b.length * 0.9));
  const url = build(b);
  return url.length <= maxLength ? url : `${base}?labels=question`;
}
