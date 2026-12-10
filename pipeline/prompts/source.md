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
sensitive-topic rules).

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
6. **Lessons from the pilot (2026-12-pilot):**
   - Cite the exact URL that contains the excerpt (the PDF, not the landing
     page that links to it). If a page is bot-blocked and you used a mirror,
     say so in `locator`.
   - Copy excerpts from raw text, character for character (minus signs,
     curly quotes, "d = .05" not "0.05"). No stray spaces.
   - Every number in `figure` and `explanation` must appear in a cited
     source. No uncited context, no figures from secondary write-ups cited to
     a page that doesn't contain them.
   - When an answer depends on a magnitude, quote a numeric excerpt; a
     qualitative abstract of a paywalled paper is not enough.
   - Check subgroups before using a comparison (age, sex, working-age vs
     all). If the comparison reverses for a large subgroup, pick the
     subgroup-robust framing or drop it.
   - Look for a larger or newer meta-analysis and the main published critique,
     and make sure the answer survives them; cite the strongest.
   - When a survey item is the source, copy its exact wording into the prompt.
   - Back the misconception with a survey where one exists (Ipsos Perils of
     Perception, Gapminder, KFF, Gallup…) as a second source of kind
     `perception-survey`. If no survey exists, say the direction is argued.
   - For working papers, use the latest revision (check the Internet Archive
     if the site is down), record the version/date quoted, and prefer a
     published version.
   - If an excerpt joins non-adjacent text (two table rows, two sentences),
     mark the gap with […].
   - Record how a survey defined its terms to respondents in `locator`.
   - For data computed from a dataset (medians, shares), state which rows
     were included and how "don't know" was handled.
7. **No grounding → drop it.** Don't stretch a source to fit. Record why.
8. Write `content/questions/<domain>/<id>.json` with `status: "draft"`,
   `last_verified` = today, `review_after` = when the next edition of the data
   could change the answer (usually 2–3 years), `pipeline.batch` = batch id.
9. Run `pnpm validate` until it passes.

## Output
List of files written, and a table of dropped candidates with reasons.
