import type { Metadata } from "next";
import { DomainFilter } from "@/components/DomainFilter";
import { SampleBanner } from "@/components/SampleBanner";
import { isSampleBank } from "@/lib/bank";
import { readDoc } from "@/lib/docs";
import { DOMAINS } from "@/lib/domains";
import { fullQuestions } from "@/lib/questions-full";
import type { Question } from "@/lib/schema";
import { REPO_URL } from "@/lib/site";

const doc = readDoc("methodology.md");

export const metadata: Metadata = {
  title: doc?.title ?? "Methodology and sources",
  description: doc?.description ?? "How every Worldview question is chosen, sourced and checked, with the full source list.",
};

export default function MethodologyPage() {
  const groups = DOMAINS.map((d) => ({ ...d, questions: fullQuestions.filter((q) => q.domain === d.id) })).filter((g) => g.questions.length > 0);

  return (
    <div className="flex flex-col gap-14">
      {doc ? (
        <div className="prose" dangerouslySetInnerHTML={{ __html: doc.html }} />
      ) : (
        <section className="flex flex-col gap-4">
          <h1 className="font-serif text-4xl font-semibold">Methodology and sources</h1>
          <p className="max-w-prose leading-relaxed text-muted">
            The full methodology is being written. In short: every question passes five filters, is backed by an official source or a
            peer-reviewed meta-analysis quoted word for word, and is checked by an adversarial reviewer before it ships. The question format is
            documented in the{" "}
            <a href={`${REPO_URL}/blob/main/docs/question-format.md`} className="text-ink underline">
              repository
            </a>
            .
          </p>
        </section>
      )}

      <section aria-labelledby="sources-h" className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <h2 id="sources-h" className="font-serif text-3xl font-semibold">
            Every question and its sources
          </h2>
          <p className="max-w-prose leading-relaxed text-muted">
            The complete bank, with the answer, the exact figure and the quoted excerpt from each source. Found an error or a better source?{" "}
            <a href={`${REPO_URL}/issues/new`} className="text-ink underline">
              Open an issue
            </a>
            .
          </p>
        </div>
        {isSampleBank && <SampleBanner />}

        {groups.length === 0 ? (
          <p className="rounded-xl border border-line bg-surface p-6 leading-relaxed">
            No questions have shipped yet. The bank is being built; each question will appear here with its sources as soon as it passes review.
          </p>
        ) : (
          <>
            <nav aria-label="Domains" className="flex flex-wrap gap-2 text-sm">
              {groups.map((g) => (
                <a key={g.id} href={`#d-${g.id}`} className="rounded-full border border-line bg-surface px-3 py-1.5 no-underline hover:border-accent">
                  {g.name} <span className="text-muted tabular-nums">{g.questions.length}</span>
                </a>
              ))}
            </nav>
            <DomainFilter domains={groups.map((g) => ({ id: g.id, name: g.name, count: g.questions.length }))}>
              {groups.map((g) => (
                <section key={g.id} id={`d-${g.id}`} data-domain={g.id} aria-labelledby={`d-${g.id}-h`} className="flex scroll-mt-6 flex-col gap-3">
                  <h3 id={`d-${g.id}-h`} className="font-serif text-2xl font-semibold">
                    {g.name}
                  </h3>
                  <ol className="flex flex-col gap-2">
                    {g.questions.map((q) => (
                      <QuestionSources key={q.id} q={q} />
                    ))}
                  </ol>
                </section>
              ))}
            </DomainFilter>
          </>
        )}
      </section>
    </div>
  );
}

function QuestionSources({ q }: { q: Question }) {
  return (
    <li id={q.id} className="scroll-mt-6">
      <details className="group rounded-xl border border-line bg-surface">
        <summary className="flex min-h-12 cursor-pointer list-none items-start gap-3 p-4">
          <span className="flex flex-1 flex-col gap-1">
            <span className="leading-snug">{q.prompt}</span>
            <span className="text-sm text-muted">
              Answer: <span className="text-ink">{q.options[q.answer]}</span>
            </span>
          </span>
          <span aria-hidden="true" className="text-muted transition group-open:rotate-90">
            ›
          </span>
        </summary>
        <div className="flex flex-col gap-4 border-t border-line px-4 py-4 text-sm leading-relaxed">
          <p>
            <span className="font-medium">Figure: </span>
            {q.figure} ({q.figure_year})
          </p>
          <ul className="flex flex-col gap-4">
            {q.sources.map((s, i) => (
              <li key={i} className="flex flex-col gap-1.5">
                <a href={s.url} target="_blank" rel="noopener noreferrer" className="font-medium underline">
                  {s.publisher}, {s.title} ({s.year})
                </a>
                <blockquote className="border-l-2 border-line pl-3 text-muted italic">“{s.excerpt}”</blockquote>
                {s.locator && <p className="text-xs text-muted">Location: {s.locator}</p>}
              </li>
            ))}
          </ul>
          <p className="text-xs text-muted">
            Last verified {q.last_verified} · review after {q.review_after} · id <code className="font-mono">{q.id}</code>
          </p>
        </div>
      </details>
    </li>
  );
}
