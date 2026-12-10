# How to write a good question

This guide collects what the reviews have taught us so far:
- the pilot and growth batches: 100 questions, 4 failures and about 40 repairs, all logged in `pipeline/batches/`;
- a review of the sensitive questions by a second AI model from a different company (Codex);
- a plain-language pass over every prompt;
- the owner's own play-testing.

It is the craft companion to the rules in
[question-format.md](question-format.md) and the pipeline in
[methodology.md](methodology.md). The generator, sourcer and checker prompts
in `pipeline/prompts/` all point here.

When a new review teaches something general, add it here with a real example.

## 1. Pick a question worth asking

A good candidate passes all five filters in the manifesto:
- it matters for decisions;
- the answer is about size or direction;
- people get it wrong in a predictable way;
- the answer stays true for years;
- an authoritative source states it.

Things to look for:
- **Ask about size, direction or overlap.** "Has child mortality fallen by a quarter or by 60%?" works. "Which country ranks 7th?" doesn't.
- **Look for a known misconception.** The best questions have a survey showing people get it wrong (Ipsos Perils of Perception, Gapminder, YouGov, KFF, Eurobarometer). Without one, the direction of the error is only argued. Most of the current bank is argued, and that is its biggest weakness.
- **Check stability before you start.** Rankings and flows are fragile:
  - `remittances-vs-fdi-vs-aid` was true in 2023, yet foreign investment was larger in every year from 2010 to 2021. *Pull 10 or more years of the series before asking "which is largest".*
  - Pew's "God is necessary for morality" country median was 45% across 34 countries in 2019 and 31% across 25 countries in 2025. Same question, different country sample, different option.
- **Prefer wide coverage.** For cross-country attitudes, prefer the World Values Survey or Gallup World Poll (90–140 countries) over a 25–34-country Pew wave when they carry the same item.
- **Avoid single-index answers where you can.** If the answer is one organisation's classification (V-Dem regimes, SIPRI spending), name it in the prompt and say in the explanation that other indices differ.
- **Watch the balance of the bank.** Spread topics across groups and regions. "Populations & groups" had one Muslim-population item from the pilot, and the 2026-12-grow batch drafted two more (both were later dropped); four of the domain's nine items at the end of the batch are about the US. In "Men & women", correct the overstatement error as often as the denial error.

## 2. Research: find the number that holds up

- **Go to the primary document.** Cite the PDF, table, workbook or API that contains the excerpt, not the landing page that links to it. Our World in Data, news stories and perception surveys can never be the only support.
- **Copy, don't retype.** Excerpts are copied character for character from the raw text (`pdftotext`, raw HTML, the spreadsheet cell). Summarising fetch tools paraphrase silently. If you join text that isn't adjacent, mark the gap with `[…]`.
- **Record where you read it.** If the page was bot-blocked and you used a mirror or the Internet Archive, say so in `locator`. For working papers, record the version and date you quoted.
- **Quote numbers for magnitudes.** When the answer depends on a size, quote a numeric excerpt; a qualitative abstract of a paywalled paper is not enough.
- **Record survey definitions.** Note in `locator` how the survey defined its terms to respondents.
- **Every number needs a home.** Each number in `prompt`, `figure` and `explanation` must appear in a cited source or be recomputed from one. If you recompute, write in the `locator`:
  - which rows you used;
  - whether the result is weighted or unweighted;
  - how "don't know" answers were handled;
  - the date of the API call.

  A recurring repair in both batches was a stray context sentence with no source behind it ("South Asia had the most not long ago", "much smaller").
- **Check the arithmetic in someone else's headline.** "Larger than foreign investment and aid combined" contradicted the draft's own figures. A draft's opposite error quoted Pew's "majorities in 16 of 34 countries"; Pew's own topline table shows 17.
- **Check alternative definitions and populations.** For each answer, ask what a reasonable person could use instead, and whether that lands on another option:
  - a different year or edition (newest data first, but check the previous one);
  - the publisher's own other estimate: Pew's figure for Muslim fertility in "Europe" included Russia and the Balkans, while its estimate for the EU plus Norway and Switzerland (2.6) made a wrong option defensible, so the question was dropped;
  - a stricter or looser definition: counting only birth registrations with a certificate shrank Nigeria's 2018 urban–rural gap from 28 to 14 points; a broad "long-term health condition" gives a UK disability employment gap of 16.5 points against 29.4 on the standard definition;
  - a weighted share of people vs the median country vs an average of national figures;
  - an unrounded vs a rounded figure.
- **Check the big subgroups.** Age, sex and working-age vs all adults. If a comparison reverses for a large subgroup, choose a framing that holds or drop it. In the pilot, US immigrants' labour-force participation reversed for working-age adults, so the question was replaced. If a large subgroup merely lands near another option (poor *children* in the US are 29% non-Hispanic White, not 41%), say so in the explanation.
- **Find the newest and strongest evidence, and the main critique.** For psychology, look for the multi-lab replication, the larger meta-analysis and any corrigendum; the deliberate-practice question needed a corrigendum. For working papers, use the latest revision and prefer the published version.
- **Use the right source kind.** Pew's population estimates are demographic syntheses, not a `values-survey`. A wrong kind can let a question past the stricter rules for sensitive topics, and `world-muslim-share-change` was dropped for exactly this.
- **Stop when it doesn't ground.** Rigor beats quantity. Record why a candidate was dropped. Most drops in the growth batch were missing primary text, a broken series, or no evidence of the misconception.

## 3. Write the prompt: plain, exact, short

The owner could not follow the original heritability prompt on first read ("…the share of the variation between people in a population that is statistically associated with genetic differences"). A question you can't understand tests reading, not knowledge of the world.

- **One read, no background.** Write for a curious teenager. Aim for under 35 words and one idea. Lead with what is measured, then add the qualifiers.
- **Use everyday words for technical terms:**

  | Technical term | Everyday wording |
  | --- | --- |
  | under-five mortality rate | a newborn's chance of dying before age 5 |
  | noncommunicable diseases | diseases you can't catch, such as heart disease and cancer |
  | GDP at PPP | economic output, adjusted for price differences |
  | Cohen's d of 0.5 | about half the usual spread in scores |
  | tertiary education | higher education |

  Keep the exact definition in the explanation and the `locator`.
- **Name the denominator that decides the answer.** If another reading would pick a different option, the prompt must say which one it means:
  - "the median country" vs "all people, weighted by population";
  - the OECD average of national gaps vs a pooled figure;
  - "at market exchange rates";
  - "registered with or without a certificate";
  - the named index or survey and its year.

  Keep the qualifiers that decide the answer, and cut the ones that don't.
- **Use the survey's own wording** for attitude items (Pew's questionnaire item: "When jobs are scarce, men should have more right to a job than women"), and name its response categories separately (e.g. "completely or mostly agree"). "Speak English less than very well" is not "speak little English".
- **Stay neutral.** No loaded verbs, no trick questions, no double negatives, no "which of these is NOT".

## 4. Write the options

- Use 3–4 options by default (the schema allows 2–5; 2 for a pure comparison), in ascending order wherever they have a magnitude.
- Space them so that only one option is defensible, even after allowing for uncertainty in the figure, other definitions and the large subgroups from section 2. Wide bands or orders of magnitude work best. Check the distance from the true figure to every option, not just the correct one.
- Trend options should be things people can picture: "fallen by about 60%", "about the same", "doubled".
- Prefer figures the source reports. A direct calculation from cited data (a median, a share, a ratio) is fine when the method is in the `locator`. A model-derived answer needs its assumptions disclosed and evidence that plausible alternatives leave the same option correct. The "share of boys scoring above the average girl" figure came from a bell-curve model with equal spreads, but the OECD reports that boys' scores are more spread out, so the cross-vendor review recommended asking about a reported figure instead, such as the share below the baseline proficiency level.

## 5. Write the explanation

- 1–3 plain sentences: the figure, what it means, and the main caveat.
- **Cover both errors.** Say what the people who guessed too high got wrong, and what the people who guessed too low got wrong. This is required for sensitive topics and recommended everywhere.
- **Give the counterweight when the source has one.** The immigrant fiscal question first gave only the reassuring total. The OECD's own report also says immigrants pay less per person than the native-born in most countries, and that the result depends on age and type of migration.
- **Separate the measured fact from why it exists.** Explain a cause only if it is established, and then cite it. If the cause is debated, the explanation may say so. Never make a contested cause the answer.
- **Say that averages don't describe individuals.** This applies to country medians as well as group averages.

## 6. The misconception

- `misconception.belief` must actually be false. Check it against the data. One draft stated a "wrong belief" that was true: most of the US poor are *not* non-Hispanic White.
- Keep it within the measured population and the survey's categories. "Most of the world rates life poorly" needs data weighted by population, not a country median.
- Back it with a perception survey (source kind `perception-survey`) where one exists, listed after the source that supports the answer (it can never be the first source). If none exists, write that the direction is argued.

## 7. Sensitive topics (men & women, populations & groups, cultures)

These are a core part of the bank, so they get the strictest treatment:
- **Sources:** at least one strict-tier source (meta-analysis, large study, national statistics, UN agency, OECD, World Bank or values survey), for every question in these domains and any question flagged `sensitive`. Other official sources can add evidence alongside it. A survey of what people believe never supports the answer itself.
- **Fields:** `misconception.opposite` and an honest `causal_claim` are required.
- **What to ask:** measured facts only: an effect size, how much two distributions overlap, the direction of a trend, how much countries vary. Never ask why a difference exists.
- **Overstatement and denial:** correct both errors across the bank, and explain both in every question.
- **The checker's pass:** look for loaded framing, cherry-picked studies, a cause presented as settled when it isn't, and anything that invites judging individuals by a group average.

## 8. The checker's checklist

A fresh checker who didn't write the question:

1. Opens every URL and confirms each excerpt in the raw text.
2. Recomputes every computed number.
3. Tries the alternatives from section 2 (definition, population, year, subgroup, weighting) and records where each lands.
4. Checks by hand that every number in the prompt, figure and explanation is sourced. `pnpm audit:numbers` gives leads (numbers that no excerpt or locator quotes literally), not a complete list.
5. Reads the prompt once as a newcomer: is it plain, exact and neutral?
6. Checks that the misconception is false and the source kinds are honest.
7. Writes `pass`, `pass-with-edits` or `fail` with notes. A fix that would change what the question tests is a `fail`.

## 9. Common failures and fixes

| Failure | Example | Fix |
| --- | --- | --- |
| Answer true for one year only | remittances vs foreign investment | Pull 10+ years; drop if the answer flips |
| Population chosen so the answer works | Muslim fertility in Europe incl. Russia | Use the publisher's estimate for the population the myth is about |
| Modelled figure taken as reported | boys above the girls' average | Ask about a reported share |
| Uncited context sentence | "South Asia had the most not long ago" | Cite it or cut it |
| Headline arithmetic not checked | "larger than FDI and aid combined" | Recompute from the table |
| Denominator unclear | trust in science (pooled share) vs country medians | Name it in the prompt |
| Jargon in the prompt | heritability, Cohen's d | Everyday words; definition in the explanation |
| Misconception actually true | US poor and race | Test the belief against the data |
| One-sided explanation | immigrant fiscal balance | Add the source's own counterweight |
| Wrong source kind | Pew population estimates as a values survey | Use the honest kind; drop if it isn't strict-tier |
| Excerpt joins non-adjacent text | two sentences or table rows | Quote one passage or mark the gap with […] |
| Large subgroup lands on another option | poor children, adults 65+ | Say so in the explanation, or reframe |
