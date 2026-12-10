# Worldview — how accurate is your mental model of the world?

A simple public website with short, sourced quizzes that test whether your
intuitions about the world (magnitudes, trends, distributions, causes) match
reality. Inspired by Hans Rosling's *Factfulness* / the Gapminder "chimp test",
but broader: demography, health, economics, human nature, culture, energy,
violence, education, politics.

Owner: Miguel. Repo is public. Deployed on Vercel.

## Hard constraints

- **No database. No accounts. No stored results.** Users take the test in the
  browser; scoring happens client-side.
- Backend only where needed (e.g. a serverless route that renders the share
  image). Everything else static.
- Excellent on **phone and desktop**.
- **Sharing best practices**: a result link that encodes the score in the URL
  (e.g. `/r/<encoded>`), a dynamic Open Graph image showing the result, Web
  Share API on mobile, copy-link fallback, buttons for X / WhatsApp / LinkedIn.
- Every question backed by an official source or peer-reviewed meta-analysis.

## 1. What "a good mental model of the world" means (the core)

Definition: your model is accurate when your gut estimates of **magnitudes,
trends, distributions and causes** are close to reality — not when you know
trivia you could look up.

Question filters (every question must pass all):
1. **Decision-relevant** — being wrong would change how someone argues, votes
   or acts. "Who wrote Hamlet" fails; "share of the world in extreme poverty"
   passes.
2. **Magnitude or direction, not a name** — how many, rising or falling, which
   is bigger.
3. **Prone to systematic error** — people are predictably wrong in one
   direction (e.g. assume the world is getting worse). That is where the
   insight is.
4. **Stable for years** — the answer won't flip next year.
5. **Backed by an authoritative source** (section 3).

Domains (11):
1. Demography & population
2. Health & biology
3. Economics & development
4. Human nature & psychology (heritability, biases, what replicates)
5. **Men & women** — sex differences: effect sizes, overlap, trends, how gaps
   vary across countries *(sensitive pillar)*
6. **Populations & groups** — differences between populations and ethnic
   groups in official data *(sensitive pillar)*
7. **Countries & cultures** — values surveys, religion, institutions
   *(sensitive pillar)*
8. Energy, environment & climate
9. Violence, crime & conflict
10. Education, science & technology
11. Government & politics (budgets, democracy, public spending)

### Sensitive topics are a core pillar (issue #10)

Differences between men and women, between populations and ethnic groups, and
between countries and cultures are what people avoid discussing, yet they
shape society, psychology and policy. A good mental model cannot skip them.

- **Weight**: domains 5–7 are first-class. Tests are stratified evenly across
  all 11 domains, so these three make up roughly a quarter of every test
  length, comparable to economics or health.
- **Strictest sourcing**: large official datasets, meta-analyses and major
  surveys only (World Values Survey, OECD/PISA, WHO, national statistics,
  large meta-analyses of sex differences).
- **Neutral, descriptive wording**: test *measured* facts — the size of a gap
  (effect size), how much distributions overlap, the direction of a trend,
  how a difference varies across countries.
- **Measured vs. why**: keep what is measured separate from why it exists.
  When the cause is scientifically contested, the explanation says so, and a
  contested causal claim is never the correct answer (`causal_claim` field).
- **Both errors**: explanations name the misconception of people who
  overstate differences *and* of people who deny measured ones
  (`misconception.opposite`).
- **Extra scrutiny**: the adversarial checker reviews these questions for
  loaded framing and cherry-picked sources.

## 2. Question format

- Multiple choice with options spread across orders of magnitude
  (Rosling-style, often 3–4 options).
- Types: level ("what share…"), trend ("doubled / same / halved"),
  comparison ("which is larger, X or Y").
- **Confidence per answer** (e.g. 50 / 70 / 90 / 100%) → we score accuracy
  *and* calibration.
- After each answer (or at the end): the real figure, the source, and one line
  on *why people get this wrong*.

Tests: **Quick (20)**, **Standard (50)**, **Full (100)**, each stratified across
domains. Results: overall score, per-domain breakdown, calibration, comparison
with the random-guess "chimp" baseline. No difficulty levels.

## 3. Sourcing standard

Each question is a file in `content/questions/` (YAML or JSON) with:
- id, domain, tags, type, prompt, options, correct option
- exact figure + reference year
- primary source: name, URL, quoted excerpt supporting the answer
- `last_verified` date and `review_after` (when it could go stale)
- `misconception`: the common wrong belief and its direction

Accepted sources (in priority order): UN agencies (UN DESA Population
Division, WHO, UNICEF, UNESCO), World Bank, IMF, OECD, Our World in Data and
Gapminder (citing their underlying source), IEA, IPCC, World Values Survey,
national statistics offices, meta-analyses / large replicated studies. Not
accepted as primary: single studies, news articles, think tanks.

## 4. Research pipeline (agents)

1. **Generate** — one agent per domain proposes ~3× the needed questions,
   ranked against the filters.
2. **Source** — a separate agent with web access must find and quote the
   primary source. No grounding → dropped.
3. **Adversarial check** — a fresh agent sees only question + source and tries
   to break it (ambiguous? outdated? another option also defensible? loaded
   wording?).
4. **Human review** — Miguel approves/rejects (a simple local review page or a
   PR per batch is fine).
5. **CI validation** — schema check, required fields, link check, stale-date
   warnings.

Document the methodology in the repo and on the site.

## 5. The app

Pages: Home, Take a test (20/50/100), Result (shareable URL + OG image),
Why this matters (the manifesto from section 1), Methodology & sources
(full question bank sources).

Stack suggestion: Next.js (App Router) on Vercel, questions bundled as JSON at
build time, `next/og` for result images. Keep it minimal.

## Phases

- **Phase 1 — Manifesto & rubric**: write the "why" page content, definition,
  domains and question filters (`docs/manifesto.md` → site page).
- **Phase 2 — Pilot bank**: ~30 questions through the full pipeline; tune the
  process; then grow to 100 to support all test lengths.
- **Phase 3 — MVP site**: test flow, results, sharing, why + methodology pages,
  deployed on Vercel.
- **Later — LLM benchmark**: grow the bank to 300–500, run models through the
  API without tools, report accuracy + calibration per domain, keep a private
  held-out set to avoid contamination, leaderboard page.
