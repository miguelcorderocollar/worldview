# Question format

For how to write a good question (research, wording, options, common
failures), see [question-guide.md](question-guide.md).

Each question is one JSON file at `content/questions/<domain>/<id>.json`.
The file name must equal the `id`, and the folder must equal the `domain`.
The schema lives in [`lib/schema.ts`](../lib/schema.ts); `pnpm validate`
enforces it.

| Field | Required | Meaning |
| --- | --- | --- |
| `id` | yes | kebab-case, unique, stable (used in result links) |
| `domain` | yes | one of `demography`, `health`, `economics`, `psychology`, `sex-differences`, `group-differences`, `cultures`, `energy`, `violence`, `education`, `government` |
| `tags` | no | free kebab-case tags |
| `type` | yes | `level` (what share / how many), `trend` (rising / same / falling), `comparison` (which is larger) |
| `prompt` | yes | the question, 15–320 characters, neutral and plain: understandable on one read without background, jargon in everyday words |
| `options` | yes | 2–5 options, ordered (ascending magnitude where it applies) |
| `answer` | yes | index of the correct option |
| `figure`, `figure_year` | yes | the exact figure behind the answer and its reference year |
| `explanation` | yes | 1–3 sentences shown after answering |
| `misconception` | yes | `belief` (the common wrong belief), `direction` (`too-pessimistic`, `too-optimistic`, `overestimate`, `underestimate`, `wrong-direction`, `other`) and `opposite` (the opposite error; required for sensitive questions) |
| `causal_claim` | sensitive | `none` (purely descriptive), `established` (a cited, consensus cause is mentioned) or `contested` (the explanation says the cause is debated). A contested cause is never the correct answer. |
| `sources` | yes, ≥1 | `title`, `publisher`, `kind`, `url`, `excerpt` (verbatim quote), optional `locator` (page/table), `year`, `accessed` |
| `sensitive` | for sensitive domains | must be `true` in `sex-differences`, `group-differences` and `cultures` |
| `last_verified` | yes | date the source was last checked (YYYY-MM-DD) |
| `review_after` | yes | date after which the figure may be stale; CI warns once it passes |
| `status` | yes | `draft` (not shipped), `checked` (passed the adversarial check, shipped), `approved` (Miguel approved) |
| `pipeline` | no | `batch`, `checker_verdict`, `checker_notes` |

## Rules the validator enforces

- Every source has a verbatim `excerpt` of at least 20 characters.
- Source `kind` is from the accepted list (PLAN.md §3). Polls that document
  the misconception (Ipsos Perils of Perception, KFF, Gallup opinion polls)
  use kind `perception-survey`: they never support the answer and can't be
  the first source. Our World in Data or
  Gapminder alone is not enough; add the underlying primary source.
- Sensitive domains (`sex-differences`, `group-differences`, `cultures`, or any
  question flagged `sensitive`) are a core pillar (issue #10) and use the
  strictest tier: at least one source of kind `meta-analysis`, `large-study`,
  `national-statistics`, `un-agency`, `oecd`, `world-bank` or `values-survey`,
  plus `misconception.opposite` and `causal_claim`.
- `answer` is in range, options are unique, `review_after` follows
  `last_verified`, `last_verified` is not in the future, ids are unique.
- `pnpm validate:links` checks every source URL. A 404 is an error; 401/403/429
  (bot protection) is a warning.

## Commands

```sh
pnpm validate        # schema and consistency
pnpm validate:links  # plus link check
pnpm bank            # validate and write lib/generated/*.json for the site
pnpm check           # validate, lint, typecheck, tests, build (what CI runs)
```

To work on the site before the real bank is big enough, run it on the fake
fixture bank in `tests/fixtures/sample-bank/` (25 placeholder questions over
all 11 domains). The site shows a "Sample bank" banner, and the build refuses
the flag on Vercel production.

```sh
WORLDVIEW_SAMPLE_BANK=1 pnpm dev
```

Drafts are validated but not shipped. Only `checked` and `approved` questions
reach the site.
