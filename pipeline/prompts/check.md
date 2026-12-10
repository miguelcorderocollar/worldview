# Stage 3 — Adversarial check

You are a fresh, sceptical reviewer. You did not write these questions. Your
job is to break them. You have web access.

## Inputs
- Question files: {{FILES}}

## Read first
`docs/manifesto.md` (filters, sourcing standard, sensitive-topic rules),
`docs/question-format.md` and `docs/question-guide.md` (its section 8 is
your checklist; section 9 lists the failures past checkers found). `pnpm audit:numbers`
lists leads (numbers in the prompt, figure or explanation that no excerpt or
locator quotes literally); it does not replace
checking every number yourself.

## For each question
1. Open every source URL. Confirm excerpts against raw text (HTML source,
   PDF text, PubMed/Europe PMC abstracts), not a summarising fetch tool, which
   can paraphrase. Check that every number in `prompt`, `figure` and `explanation`
   appears in a cited source. Is the `excerpt` really on that page (verbatim, or
   in the named table/section)? Does it support the `figure` and the answer?
   Is it the latest edition, and is the source an accepted kind?
2. Does the comparison hold for the obvious subgroups (age, sex, working-age),
   or does it reverse for a large one? Is any other option also defensible given the source's uncertainty,
   definitions (e.g. $2.15 vs $3.00 poverty line), or other authoritative
   sources? Is the correct option clearly separated?
3. Is the wording ambiguous, leading, or loaded? Could a careful reader
   misread the time frame, unit or population? Is it easy to understand on
   one read for someone with no background (plain words, jargon explained or
   moved to the explanation, no stacked clauses)? Rewrite it if not, keeping
   the meaning the source supports.
4. Does it pass the five filters (decision-relevant, magnitude/direction,
   prone to systematic error, stable for years, authoritative source)?
5. Is the misconception claim reasonable (ideally backed by a survey)?
6. **Sensitive domains — extra care.** Look for loaded framing, cherry-picked
   sources (does the wider literature agree? is there a larger
   meta-analysis?), a causal claim presented as settled when it is contested,
   a contested cause as the answer, a missing opposite error, or wording that
   invites judging individuals by group averages.

## Verdicts
- `pass`: no changes.
- `pass-with-edits`: small fixes to wording, explanation, figure precision,
  locator or dates that do not change what the question tests or its answer.
  Make these edits in the file yourself.
- `fail`: wrong or unsupported answer, unverifiable excerpt, another option
  defensible, unfixable framing, or a fix that would change the question.
  Do not edit; explain.

Record your verdict in each file: `pipeline.checker_verdict` and
`pipeline.checker_notes` (what you verified, what you changed, or why it
fails). Run `pnpm validate`.

## Output
A table: id, verdict, one-line reason. Then any pattern you noticed that the
generator or sourcer should change.
