import { z } from "zod";

/**
 * Question file format. One JSON file per question in
 * content/questions/<domain>/<id>.json. See docs/methodology.md.
 */

export const DOMAINS = [
  { id: "demography", name: "Demography & population", short: "Demography" },
  { id: "health", name: "Health & biology", short: "Health" },
  { id: "economics", name: "Economics & development", short: "Economics" },
  { id: "psychology", name: "Human nature & psychology", short: "Psychology" },
  { id: "sex-differences", name: "Men & women", short: "Men & women", sensitive: true },
  { id: "group-differences", name: "Populations & groups", short: "Groups", sensitive: true },
  { id: "cultures", name: "Countries & cultures", short: "Cultures", sensitive: true },
  { id: "energy", name: "Energy, environment & climate", short: "Energy & climate" },
  { id: "violence", name: "Violence, crime & conflict", short: "Violence" },
  { id: "education", name: "Education, science & technology", short: "Education & tech" },
  { id: "government", name: "Government & politics", short: "Government" },
] as const;

export type DomainId = (typeof DOMAINS)[number]["id"];
export const DOMAIN_IDS = DOMAINS.map((d) => d.id) as [DomainId, ...DomainId[]];

export const SOURCE_KINDS = [
  "un-agency", // UN DESA, WHO, UNICEF, UNESCO, UNODC, FAO, ILO…
  "world-bank",
  "imf",
  "oecd",
  "owid-gapminder", // must also cite the underlying source
  "iea",
  "ipcc",
  "values-survey", // World Values Survey, Pew Global Attitudes, Gallup World Poll
  "national-statistics", // national statistics offices, government agencies
  "meta-analysis", // peer-reviewed meta-analysis or systematic review
  "large-study", // large replicated study / registered multi-site replication
  "other-official", // other intergovernmental or official body (e.g. SIPRI, IHME GBD)
  // Evidence for the misconception only (Ipsos Perils of Perception, KFF, Gallup
  // opinion polls…). Never supports the answer and can't be the first source.
  "perception-survey",
] as const;

/**
 * Sensitive domains (men & women, populations & groups, countries & cultures)
 * are a core pillar of the bank (issue #10) and use the strictest sourcing
 * tier: every question needs at least one source of these kinds.
 */
export const SENSITIVE_SOURCE_KINDS = [
  "meta-analysis",
  "large-study",
  "national-statistics",
  "un-agency",
  "oecd",
  "world-bank",
  "values-survey",
] as const;

export const SENSITIVE_DOMAINS: readonly DomainId[] = DOMAINS.filter((d) => "sensitive" in d && d.sensitive).map((d) => d.id);

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "must be YYYY-MM-DD");

export const SourceSchema = z.object({
  /** Human-readable title of the document, table or dataset. */
  title: z.string().min(5),
  /** Publishing body or authors, e.g. "UN DESA Population Division" or "Hyde (2005)". */
  publisher: z.string().min(2),
  kind: z.enum(SOURCE_KINDS),
  url: z.url(),
  /** Verbatim excerpt from the source that supports the answer. */
  excerpt: z.string().min(20),
  /** Where in the document the excerpt is (page, table, section). */
  locator: z.string().optional(),
  /** Year the data or publication refers to. */
  year: z.number().int().min(1900).max(2100),
  accessed: isoDate,
});

export const QuestionSchema = z
  .object({
    id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "kebab-case id"),
    domain: z.enum(DOMAIN_IDS),
    tags: z.array(z.string().regex(/^[a-z0-9-]+$/)).default([]),
    type: z.enum(["level", "trend", "comparison"]),
    prompt: z.string().min(15).max(320),
    options: z.array(z.string().min(1).max(120)).min(2).max(5),
    /** Index into options. */
    answer: z.number().int().min(0),
    /** The exact figure behind the correct answer, in words, e.g. "8.5% of the world population (2024)". */
    figure: z.string().min(3).max(200),
    /** Reference year of the figure. */
    figure_year: z.number().int().min(1900).max(2100),
    /** Short explanation shown after answering. */
    explanation: z.string().min(20).max(600),
    misconception: z.object({
      /** The common wrong belief, one line. */
      belief: z.string().min(10).max(300),
      direction: z.enum(["too-pessimistic", "too-optimistic", "overestimate", "underestimate", "wrong-direction", "other"]),
      /** The opposite error (e.g. denying a measured gap vs overstating it). Required for sensitive questions. */
      opposite: z.string().min(10).max(300).optional(),
    }),
    /**
     * Whether the question touches on why a difference exists. Questions test
     * measured facts; a contested cause is never the correct answer.
     * Required for sensitive questions.
     *   none        the question is purely descriptive and the explanation makes no causal claim
     *   established the explanation mentions a cause with strong consensus, cited
     *   contested   the explanation says explicitly that the cause is debated
     */
    causal_claim: z.enum(["none", "established", "contested"]).optional(),
    sources: z.array(SourceSchema).min(1),
    sensitive: z.boolean().default(false),
    last_verified: isoDate,
    review_after: isoDate,
    status: z.enum(["draft", "checked", "approved"]),
    /** Pipeline trail: who/what generated, sourced and checked this question. */
    pipeline: z
      .object({
        batch: z.string(),
        checker_verdict: z.enum(["pass", "pass-with-edits", "fail"]).optional(),
        checker_notes: z.string().optional(),
      })
      .optional(),
  })
  .superRefine((q, ctx) => {
    if (q.answer >= q.options.length) {
      ctx.addIssue({ code: "custom", path: ["answer"], message: "answer index out of range" });
    }
    if (new Set(q.options.map((o) => o.trim().toLowerCase())).size !== q.options.length) {
      ctx.addIssue({ code: "custom", path: ["options"], message: "duplicate options" });
    }
    if (q.review_after <= q.last_verified) {
      ctx.addIssue({ code: "custom", path: ["review_after"], message: "review_after must be after last_verified" });
    }
    const sensitive = SENSITIVE_DOMAINS.includes(q.domain) || q.sensitive;
    if (sensitive) {
      if (!q.misconception.opposite) {
        ctx.addIssue({ code: "custom", path: ["misconception", "opposite"], message: "sensitive questions must describe the opposite error too" });
      }
      if (!q.causal_claim) {
        ctx.addIssue({ code: "custom", path: ["causal_claim"], message: "sensitive questions must declare causal_claim" });
      }
      const ok = q.sources.some((s) => (SENSITIVE_SOURCE_KINDS as readonly string[]).includes(s.kind));
      if (!ok) {
        ctx.addIssue({
          code: "custom",
          path: ["sources"],
          message: `sensitive questions need at least one source of kind ${SENSITIVE_SOURCE_KINDS.join(", ")}`,
        });
      }
    }
    if (SENSITIVE_DOMAINS.includes(q.domain) && !q.sensitive) {
      ctx.addIssue({ code: "custom", path: ["sensitive"], message: `questions in '${q.domain}' must set sensitive: true` });
    }
    if (q.sources[0]?.kind === "perception-survey") {
      ctx.addIssue({ code: "custom", path: ["sources", 0, "kind"], message: "the first source must support the answer, not the misconception" });
    }
    if (q.sources.every((s) => s.kind === "owid-gapminder" || s.kind === "perception-survey")) {
      ctx.addIssue({
        code: "custom",
        path: ["sources"],
        message: "Our World in Data / Gapminder must be accompanied by the underlying primary source",
      });
    }
  });

export type Question = z.infer<typeof QuestionSchema>;
export type Source = z.infer<typeof SourceSchema>;

/** The subset of a question shipped to the browser. */
export type ClientQuestion = Pick<
  Question,
  "id" | "domain" | "type" | "prompt" | "options" | "answer" | "figure" | "figure_year" | "explanation" | "misconception" | "causal_claim"
> & { source: Pick<Source, "title" | "publisher" | "url" | "year"> };
