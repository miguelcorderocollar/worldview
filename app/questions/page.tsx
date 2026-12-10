import type { Metadata } from "next";
import Link from "next/link";
import { QuestionBankFilter } from "@/components/QuestionBankFilter";
import { SampleBanner } from "@/components/SampleBanner";
import { isSampleBank } from "@/lib/bank";
import { DOMAINS } from "@/lib/domains";
import { fullQuestions } from "@/lib/questions-full";
import { reportIssueUrl } from "@/lib/report";
import type { Question } from "@/lib/schema";
import { REPO_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Question bank",
  description: "Every Worldview question with its answer, the exact figure, the explanation and the quoted evidence from each source.",
};

const CAUSAL: Record<NonNullable<Question["causal_claim"]>, string> = {
  none: "None: the question and explanation are purely descriptive.",
  established: "Established: the explanation names a cause with strong consensus, cited.",
  contested: "Contested: why this difference exists is debated. The question tests only the measured figure.",
};

export default function QuestionsPage() {
  const groups = DOMAINS.map((d) => ({ ...d, questions: fullQuestions.filter((q) => q.domain === d.id) })).filter((g) => g.questions.length > 0);

  return (
    <div className="flex flex-col gap-10">
      <header className="flex flex-col gap-4">
        <h1 className="font-serif text-4xl leading-tight font-semibold tracking-tight sm:text-5xl">Question bank</h1>
        <p className="max-w-prose text-lg leading-relaxed text-muted">
          Every question in the test, with its answer, the exact figure and the quoted evidence. Open a question to see it. Spotted an
          error or know a better source? Each question has a button to report it. How questions are made:{" "}
          <Link href="/methodology" className="text-ink underline">
            methodology
          </Link>
          .
        </p>
      </header>
      {isSampleBank && <SampleBanner />}

      {groups.length === 0 ? (
        <p className="rounded-xl border border-line bg-surface p-6 leading-relaxed">
          No questions have shipped yet. Each question will appear here with its sources as soon as it passes review.
        </p>
      ) : (
        <QuestionBankFilter domains={groups.map((g) => ({ id: g.id, name: g.name, short: g.short, count: g.questions.length }))}>
          {groups.map((g) => (
            <section key={g.id} id={`d-${g.id}`} data-domain={g.id} aria-labelledby={`d-${g.id}-h`} className="flex scroll-mt-6 flex-col gap-3">
              <h2 id={`d-${g.id}-h`} className="font-serif text-2xl font-semibold">
                {g.name}
              </h2>
              <ol className="flex flex-col gap-2">
                {g.questions.map((q) => (
                  <QuestionCard key={q.id} q={q} />
                ))}
              </ol>
            </section>
          ))}
        </QuestionBankFilter>
      )}
    </div>
  );
}

/**
 * One question. Elements marked data-s are what the search looks at. The answer
 * sits behind the expander so browsing the list doesn't give the bank away.
 */
function QuestionCard({ q }: { q: Question }) {
  return (
    <li id={q.id} data-q={q.id} className="scroll-mt-6">
      <details className="group rounded-xl border border-line bg-surface open:border-accent/50">
        <summary className="flex min-h-12 cursor-pointer list-none items-start gap-3 p-4">
          <span data-s className="flex-1 leading-snug">
            {q.prompt}
          </span>
          <span aria-hidden="true" className="mt-0.5 text-muted transition group-open:rotate-90">
            ›
          </span>
        </summary>
        <div className="flex flex-col gap-5 border-t border-line px-4 pt-4 pb-4 text-sm leading-relaxed">
          <ol className="flex flex-col gap-1.5" aria-label="Options">
            {q.options.map((o, i) =>
              i === q.answer ? (
                <li key={i} className="flex items-start gap-2 rounded-lg border border-good/40 bg-good-soft px-3 py-2 font-medium">
                  <svg aria-hidden="true" viewBox="0 0 16 16" className="mt-[3px] size-4 shrink-0 text-good" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M3 8.5l3.2 3L13 4.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  <span data-s className="flex-1">
                    {o}
                  </span>
                  <span className="text-xs font-semibold tracking-wide text-good uppercase">Answer</span>
                </li>
              ) : (
                <li key={i} data-s className="rounded-lg border border-line px-3 py-2 pl-9 text-muted">
                  {o}
                </li>
              ),
            )}
          </ol>

          <div className="flex flex-col gap-1">
            <p className="text-xs font-semibold tracking-wide text-muted uppercase">Figure</p>
            <p className="font-serif text-lg leading-snug">
              <span data-s>{q.figure}</span> <span className="text-sm text-muted">({q.figure_year})</span>
            </p>
          </div>

          <p data-s className="text-base">
            {q.explanation}
          </p>

          <div className="flex flex-col gap-2">
            <p className="text-xs font-semibold tracking-wide text-muted uppercase">Why people get this wrong</p>
            {q.misconception.opposite ? (
              <ul className="flex flex-col gap-1.5">
                <li>
                  <span className="font-medium">One error: </span>
                  {q.misconception.belief}
                </li>
                <li>
                  <span className="font-medium">The opposite error: </span>
                  {q.misconception.opposite}
                </li>
              </ul>
            ) : (
              <p>{q.misconception.belief}</p>
            )}
          </div>

          {q.causal_claim && (
            <div className="flex flex-col gap-1">
              <p className="text-xs font-semibold tracking-wide text-muted uppercase">Causal claim</p>
              <p className={q.causal_claim === "contested" ? "rounded-lg bg-sunk px-3 py-2" : ""}>{CAUSAL[q.causal_claim]}</p>
            </div>
          )}

          <div className="flex flex-col gap-3">
            <p className="text-xs font-semibold tracking-wide text-muted uppercase">{q.sources.length === 1 ? "Source" : "Sources"}</p>
            <ul className="flex flex-col gap-4">
              {q.sources.map((s, i) => (
                <li key={i} className="flex flex-col gap-1.5">
                  <a href={s.url} target="_blank" rel="noopener noreferrer" className="font-medium text-ink underline">
                    <span data-s>{s.publisher}</span>, {s.title} ({s.year})
                  </a>
                  {s.kind === "perception-survey" && <p className="text-xs text-muted">Evidence for the misconception, not the answer.</p>}
                  <blockquote className="border-l-2 border-line pl-3 text-muted italic">“{s.excerpt}”</blockquote>
                  {s.locator && <p className="text-xs text-muted">Location: {s.locator}</p>}
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-line pt-4">
            <p className="text-xs text-muted">
              Last verified {q.last_verified} ·{" "}
              <a href={`#${q.id}`} className="font-mono underline" aria-label={`Permalink to ${q.id}`}>
                #{q.id}
              </a>
            </p>
            <a
              href={reportIssueUrl(REPO_URL, q)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-line px-3 text-sm font-medium no-underline hover:border-accent"
            >
              <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.6">
                <path d="M3 14V2.5M3 2.5h8l-1.5 3L11 8.5H3" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Report a problem
              <span className="sr-only"> (opens GitHub in a new tab)</span>
            </a>
          </div>
        </div>
      </details>
    </li>
  );
}
