import Link from "next/link";
import { PastGames } from "@/components/PastGames";
import { SampleBanner } from "@/components/SampleBanner";
import { isSampleBank, questions } from "@/lib/bank";
import { DOMAINS } from "@/lib/schema";
import { TESTS, TAGLINE } from "@/lib/site";

export default function Home() {
  const count = questions.length;
  return (
    <div className="flex flex-col gap-12">
      {isSampleBank && <SampleBanner />}
      <section className="flex flex-col gap-5">
        <h1 className="font-serif text-4xl leading-tight font-semibold tracking-tight text-balance sm:text-5xl">{TAGLINE}</h1>
        <p className="max-w-prose text-lg leading-relaxed text-muted">
          A short test of whether your gut sense of the world&apos;s magnitudes, trends and differences matches the data. Every answer is
          sourced. Rate your confidence as you go and see how well calibrated you are, and whether you beat a chimp picking at random.
        </p>
      </section>

      <section aria-labelledby="pick" className="flex flex-col gap-4">
        <h2 id="pick" className="text-sm font-semibold tracking-wide text-muted uppercase">
          Choose a test
        </h2>
        {count === 0 ? (
          <p className="rounded-xl border border-line bg-surface p-6 leading-relaxed">
            The question bank is being built: every question goes through sourcing and an adversarial check before it ships. Check back
            soon, or read <Link href="/why" className="underline">why this matters</Link> in the meantime.
          </p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-3">
            {TESTS.map((t) => {
              const ready = count >= t.length;
              const body = (
                <>
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="font-serif text-2xl font-semibold">{t.name}</span>
                    <span className="text-sm text-muted tabular-nums">~{t.minutes} min</span>
                  </span>
                  <span className="text-muted">
                    <span className="font-semibold text-ink tabular-nums">{t.length}</span> questions
                  </span>
                  {!ready && (
                    <span className="text-sm text-muted">
                      Not yet: the bank has {count} of {t.length}.
                    </span>
                  )}
                </>
              );
              return (
                <li key={t.slug}>
                  {ready ? (
                    <Link
                      href={`/test/${t.slug}`}
                      className="flex min-h-28 flex-col gap-1 rounded-xl border border-line bg-surface p-5 no-underline shadow-sm transition hover:border-accent hover:shadow-md"
                    >
                      {body}
                    </Link>
                  ) : (
                    <div aria-disabled="true" className="flex min-h-28 flex-col gap-1 rounded-xl border border-dashed border-line p-5 opacity-70">
                      {body}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        <p className="text-sm text-muted">
          {count > 0 && <>{count} sourced questions so far. </>}Each test draws evenly from all {DOMAINS.length} domains.
        </p>
      </section>

      <PastGames hideWhenEmpty />

      <section aria-labelledby="domains" className="flex flex-col gap-4">
        <h2 id="domains" className="text-sm font-semibold tracking-wide text-muted uppercase">
          What it covers
        </h2>
        <ul className="flex flex-wrap gap-2 text-sm">
          {DOMAINS.map((d) => (
            <li key={d.id} className="rounded-full border border-line bg-surface px-3 py-1">
              {d.name}
            </li>
          ))}
        </ul>
        <p className="max-w-prose leading-relaxed text-muted">
          Including the topics people avoid: differences between men and women, between populations, and between countries and cultures.
          Measured facts only, from the strictest sources. <Link href="/why" className="text-ink underline">Why this matters</Link> ·{" "}
          <Link href="/methodology" className="text-ink underline">How questions are sourced</Link> ·{" "}
          <Link href="/questions" className="text-ink underline">Browse every question</Link>
        </p>
      </section>
    </div>
  );
}
