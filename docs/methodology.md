---
title: Methodology & sources
description: How every Worldview question is generated, sourced, checked and reviewed, and how your score is calculated.
---

# Methodology

Every question in Worldview goes through the same five-step pipeline before it
can appear in a test. The goal is rigor over quantity: a question we cannot
ground in an authoritative source, quoted word for word, is dropped.

## 1. Generate

For each domain, an AI agent proposes about three times as many candidate
questions as a batch needs and ranks them against the five filters from
[Why this matters](/why): decision-relevant, about magnitude or direction
rather than a name, prone to systematic error, stable for years, and
answerable from an authoritative source. Each candidate names the source it
expects and the misconception it targets.

## 2. Source

A separate agent with web access takes the candidates in rank order and must
find the **primary source**: a UN agency, the World Bank, the IMF, the OECD,
the IEA, the IPCC, the World Values Survey, a national statistics office, or
a peer-reviewed meta-analysis or large replicated study. Our World in Data and
Gapminder are cited only together with the underlying source they draw on.
Single studies, news articles and think tanks are not accepted.

The agent copies a **verbatim excerpt** that supports the answer and records
where it sits in the document. It adjusts the options so that only one is
defensible given the source's uncertainty. Candidates it cannot ground are
dropped, and the reason is logged.

## 3. Adversarial check

A fresh agent, which saw neither the brainstorming nor the sourcing, gets only
the finished question and its sources and tries to break it. It reopens every
source, confirms the excerpt is really there and supports the answer, looks
for a second defensible option, ambiguous wording, outdated data or loaded
framing, and gives a verdict: pass, pass with small edits, or fail. Failed
questions are dropped.

## 4. Human review

Each batch is opened as a pull request with a summary of every question, its
answer and source. The project owner approves or rejects questions there.
Questions that passed the check are live as `checked`; approved ones become
`approved`.

## 5. Automated validation

On every change, continuous integration checks each question file against the
schema: required fields, a quoted excerpt for every source, an accepted source
kind, unique ids, consistent dates. A weekly job checks that every source link
still works and flags questions whose `review_after` date has passed, so stale
figures get re-verified.

## Sensitive topics

Some topics are ones where people's beliefs are often shaped by identity or
politics, and where errors run in both directions: some people overstate a
measured difference, others deny it. These topics are a core part of the test
(see [Why this matters](/why)), and they get stricter rules at every step:

- **Sourcing**: at least one source must be a meta-analysis, a large study, a
  national statistics office, a UN agency, the OECD, the World Bank or a major
  values survey. The validator enforces this.
- **Wording**: questions test measured facts (the size of a gap, how much
  distributions overlap, the direction of a trend, how a difference varies
  across countries), in neutral language.
- **Measured vs. why**: each question declares whether its explanation makes a
  causal claim. When the cause is debated, the explanation says so, and a
  contested cause is never the correct answer.
- **Both errors**: each explanation names the error of overstating the
  difference and the error of denying a measured one.
- **Checking**: the adversarial reviewer looks specifically for loaded
  framing, cherry-picked sources and contested causes presented as settled.

## Scoring

- **Accuracy**: correct answers as a share of the test.
- **Chimp baseline**: the score you would expect from picking at random, the
  sum of 1 / (number of options) over the questions you saw.
- **Calibration**: for each confidence level you used ("just guessing",
  60%, 80%, 100%), the share of those answers you got right. A
  well-calibrated person's hit rate matches their stated confidence. We also
  report overconfidence (average stated confidence minus accuracy) and the
  Brier score (the mean squared gap between your confidence and the outcome;
  lower is better).
- **How far off**: a wrong answer is not just wrong. When the options sit on
  a scale (a share, a multiple, a change, a count), a miss is measured by how
  many options lie between your pick and the answer, scaled so the far end of
  the scale counts as 100%. One option away is *close*, three quarters of the
  scale or more is *far off*, and anything 10 times too high or too low is
  always far off. Where the options are numbers we also say which way you
  missed and by how much ("about 5x too high", "about 20 points too low").
  Either-or questions with no scale ("which is larger?") have no distance.
- **Tests** of 20, 50 or 100 questions give each of the 11 domains an equal
  share. When the length doesn't divide evenly, the leftover places go first
  to the three sensitive pillar domains (men & women, populations & groups,
  countries & cultures), then to other domains at random. The questions are
  then shuffled.

Nothing is stored on a server. Scoring runs in your browser, and a shared
result link contains only the summary numbers. Your past games are kept in
your own browser's storage so you can look back at them; they never leave
your device, and you can clear them at any time.

## Running a new batch

The craft of writing a question (what to ask, how to research it, how to
word it, and the failures past checkers caught) is in the
[question guide](https://github.com/miguelcorderocollar/worldview/blob/main/docs/question-guide.md).

The prompts for each stage live in
[`pipeline/prompts/`](https://github.com/miguelcorderocollar/worldview/tree/main/pipeline/prompts)
and each batch's log (candidates, drops and verdicts) in
[`pipeline/batches/`](https://github.com/miguelcorderocollar/worldview/tree/main/pipeline/batches).
To run a batch:

1. Pick a batch id (`YYYY-MM-<name>`) and the target per domain.
2. Run the generate prompt once per domain group with the list of existing
   question ids. Read the candidates and strike duplicates and weak ones.
3. Run the source prompt with the surviving candidates. It writes `draft`
   files and a drop list.
4. Run the check prompt in a fresh agent with only the file paths.
5. Delete failed files, set the rest to `status: "checked"`, write the batch
   log, run `pnpm check`, and open a pull request with a table of every
   question for the owner's review.
