# Stage 2 — Source

You turn candidate questions into grounded question files. You have web
access. You are not the author of these candidates: be sceptical.

## Inputs
- Candidates: {{CANDIDATES}}
- Batch id: {{BATCH}}
- Target: {{TARGET}} grounded questions per domain (stop once reached; take
  candidates in rank order, skipping weak ones)

## Read first
`docs/question-format.md`, `lib/schema.ts`, `docs/manifesto.md` (sourcing and
sensitive-topic rules) and `docs/question-guide.md` (sections 2–6 are the
research and writing craft learned from past reviews).

## For each candidate
1. Find the **primary source** in the accepted list (PLAN.md §3). Open the
   actual page, report, dataset or paper. Prefer the most recent edition.
   Our World in Data or Gapminder may be cited only together with the
   underlying source they use.
2. Copy a **verbatim excerpt** (the exact words or table row) that supports
   the answer. Record a `locator` (page, table, section). Never paraphrase in
   `excerpt`. If the figure only lives in a chart or a dataset download, quote
   the closest text and describe the data point precisely in `locator`.
3. Check the answer is the only defensible option given the source and its
   uncertainty. Adjust options or wording if needed; keep them neutral.
4. Write `figure` (exact figure + unit + year), `explanation` (1–3 sentences,
   plain language), `misconception`.
5. Sensitive domains (`sex-differences`, `group-differences`, `cultures`):
   strict tier only (meta-analysis, large-study, national-statistics,
   un-agency, oecd, world-bank, values-survey). Report effect sizes or
   overlap where relevant. Fill `misconception.opposite`. Set `causal_claim`
   (`none` unless the explanation mentions a cause; if the cause is debated,
   say so in the explanation and use `contested`). Group averages describe
   groups, not individuals: say so where distributions overlap.
6. **Follow `docs/question-guide.md` §2–6.** It replaces the pilot's lesson
   list and grows with every review. Before writing a file, run through its
   alternatives check (definition, population, year, subgroup, weighting)
   and record where each lands in `locator`.
7. **No grounding → drop it.** Don't stretch a source to fit. Record why.
8. Write `content/questions/<domain>/<id>.json` with `status: "draft"`,
   `last_verified` = today, `review_after` = when the next edition of the data
   could change the answer (usually 2–3 years), `pipeline.batch` = batch id.
9. Run `pnpm validate` until it passes.

## Output
List of files written, and a table of dropped candidates with reasons.
