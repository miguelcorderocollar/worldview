# Stage 1 — Generate

You propose candidate questions for Worldview, a quiz that tests whether
people's intuitions about the world match the data. You do not write files.

## Inputs
- Domain(s): {{DOMAINS}}
- Number of candidates per domain: {{N}} (about 3× what the batch needs)
- Existing question ids and prompts to avoid duplicating: {{EXISTING}}

## Read first
- `docs/manifesto.md` (what we test and why; the five filters; the section on
  sensitive topics)
- `docs/question-format.md` (fields, types, rules)
- `docs/question-guide.md` (what makes a good question; lessons from past
  reviews; sections 1, 3, 4 and 7 matter most at this stage)

## Every candidate must pass all five filters
1. Decision-relevant: being wrong would change how someone argues, votes or acts.
2. Magnitude or direction, not a name.
3. Prone to systematic error, ideally in a known direction (cite the survey
   showing the error if you know one: Gapminder misconception studies, Ipsos
   Perils of Perception, YouGov, etc.).
4. Stable for years.
5. Likely answerable from an accepted source (UN agencies, World Bank, IMF,
   OECD, OWID/Gapminder with the underlying source, IEA, IPCC, World Values
   Survey, national statistics offices, meta-analyses / large replicated
   studies). Name the source you expect.

## Format rules
- 3–4 options (2 for a pure comparison), spread so that only one is defensible
  even with figure uncertainty: use orders of magnitude or wide bands,
  "doubled / about the same / halved" for trends. Options in ascending order.
- Neutral wording. No trick questions, no double negatives, no "which of
  these is NOT".
- Plain language: a curious teenager should understand the question on one
  read. Aim for under 35 words and one idea. Say technical terms
  (heritability, PPP, Cohen's d, tertiary) in everyday words, or move the
  precise definition to the explanation. Lead with what is measured, then
  the qualifiers.
- Sensitive domains (`sex-differences`, `group-differences`, `cultures`):
  test measured facts only (effect size, overlap of distributions, trend
  direction, variation across countries). Never ask why a difference exists;
  never make a contested cause the answer. Name both common errors (people who
  overstate the difference and people who deny it).

## Output
A ranked list per domain, best first. For each candidate:
`prompt`, `type`, `options`, `intended_answer`, `expected_figure`,
`expected_source` (body + dataset), `misconception` (belief + direction, and
the opposite error for sensitive domains), `filters` (one line on how it meets
each), `risk` (what could make it fail sourcing or checking).
