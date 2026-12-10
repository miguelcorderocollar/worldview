import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { Marked } from "marked";
import { REPO_URL } from "./site";

/**
 * Render a Markdown file from docs/ at build time. The docs are our own
 * reviewed content (not user input), so the HTML is used as is. Relative
 * links (e.g. to ../lib/schema.ts) point at the file on GitHub, and links to
 * the other site docs point at their pages.
 */
const SITE_PAGES: Record<string, string> = { "manifesto.md": "/why", "methodology.md": "/methodology" };

const marked = new Marked({
  gfm: true,
  walkTokens(token) {
    if (token.type !== "link") return;
    const href = token.href;
    if (/^([a-z]+:|#|\/)/i.test(href)) return;
    const file = href.replace(/^\.\//, "").split("#")[0];
    if (SITE_PAGES[file]) token.href = SITE_PAGES[file] + (href.includes("#") ? href.slice(href.indexOf("#")) : "");
    else token.href = new URL(href, `${REPO_URL}/blob/main/docs/`).toString();
  },
});

export interface Doc {
  title: string;
  description?: string;
  html: string;
}

/** Minimal frontmatter: `key: value` lines between --- fences. */
function splitFrontmatter(src: string): { data: Record<string, string>; body: string } {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(src);
  if (!m) return { data: {}, body: src };
  const data: Record<string, string> = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = /^([A-Za-z_][\w-]*):\s*(.*)$/.exec(line);
    if (kv) data[kv[1]] = kv[2].replace(/^["']|["']$/g, "").trim();
  }
  return { data, body: src.slice(m[0].length) };
}

export function readDoc(name: string): Doc | null {
  const file = join(process.cwd(), "docs", name);
  if (!existsSync(file)) return null;
  const { data, body } = splitFrontmatter(readFileSync(file, "utf8"));
  const heading = /^#\s+(.+)$/m.exec(body)?.[1];
  return {
    title: data.title ?? heading ?? name,
    description: data.description,
    html: marked.parse(body, { async: false }),
  };
}

export interface DocSection {
  id: string;
  title: string;
  html: string;
}

const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/<[^>]+>/g, "")
    .replace(/&[a-z#0-9]+;/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/**
 * The same doc split at its level-2 headings, so a page can lay sections out
 * on its own (a step list, a table of contents). `intro` is everything before
 * the first `##`, without the `#` title.
 */
export function readDocSections(name: string): (Doc & { intro: string; sections: DocSection[] }) | null {
  const doc = readDoc(name);
  if (!doc) return null;
  const [head, ...rest] = doc.html.split(/(?=<h2[^>]*>)/);
  const sections = rest.map((chunk) => {
    const m = /^<h2[^>]*>([\s\S]*?)<\/h2>\s*/.exec(chunk);
    const title = m?.[1] ?? "";
    return { id: slug(title), title, html: chunk.slice(m?.[0].length ?? 0) };
  });
  return { ...doc, intro: head.replace(/<h1[^>]*>[\s\S]*?<\/h1>\s*/, ""), sections };
}
