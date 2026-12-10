# Worldview

How accurate is your mental model of the world? Short, sourced quizzes on
magnitudes, trends and distributions, from demography to energy. Every
question cites an official source or meta-analysis with a quoted excerpt.

- Plan: [PLAN.md](PLAN.md)
- Question format: [docs/question-format.md](docs/question-format.md)

## Develop

```sh
pnpm install
pnpm dev      # http://localhost:3000
pnpm check    # what CI runs
```

No database, no accounts: questions are bundled at build time and scoring
happens in the browser.
