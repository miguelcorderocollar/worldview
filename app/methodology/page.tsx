import type { Metadata } from "next";
import Link from "next/link";
import { readDocSections } from "@/lib/docs";
import { fullQuestions } from "@/lib/questions-full";
import { REPO_URL } from "@/lib/site";

const doc = readDocSections("methodology.md");

export const metadata: Metadata = {
  title: doc?.title ?? "Methodology and sources",
  description: doc?.description ?? "How every Worldview question is chosen, sourced and checked.",
};

const STEP = /^(\d+)\.\s+(.+)$/;

export default function MethodologyPage() {
  if (!doc) {
    return (
      <article className="flex flex-col gap-10">
        <h1 className="font-serif text-4xl font-semibold">Methodology and sources</h1>
        <p className="max-w-prose leading-relaxed text-muted">
          The full methodology is being written. The question format is documented in the{" "}
          <a href={`${REPO_URL}/blob/main/docs/question-format.md`} className="text-ink underline">
            repository
          </a>
          .
        </p>
        <BankCard />
      </article>
    );
  }

  const steps = doc.sections.filter((s) => STEP.test(s.title));
  const others = doc.sections.filter((s) => !STEP.test(s.title));
  const toc = [
    ...(steps.length ? [{ id: "pipeline", title: "The pipeline" }] : []),
    ...others.map((s) => ({ id: s.id, title: s.title })),
  ];

  return (
    <div className="relative">
      <aside aria-label="On this page" className="absolute top-0 left-full ml-12 hidden h-full w-44 xl:block">
        <nav className="sticky top-8 flex flex-col gap-3 text-sm">
          <p className="text-xs font-semibold tracking-wide text-muted uppercase">On this page</p>
          <ul className="flex flex-col gap-2 border-l border-line">
            {toc.map((t) => (
              <li key={t.id}>
                <a href={`#${t.id}`} className="-ml-px block border-l border-transparent pl-3 text-muted no-underline hover:border-accent hover:text-ink" dangerouslySetInnerHTML={{ __html: t.title }} />
              </li>
            ))}
            <li>
              <Link href="/questions" className="-ml-px block border-l border-transparent pl-3 text-accent no-underline hover:border-accent">
                Question bank →
              </Link>
            </li>
          </ul>
        </nav>
      </aside>

      <article className="flex flex-col gap-14">
        <header className="prose flex flex-col">
          <h1>Methodology</h1>
          <div dangerouslySetInnerHTML={{ __html: doc.intro }} />
        </header>

        <BankCard />

        {steps.length > 0 && (
          <section aria-labelledby="pipeline" className="flex flex-col gap-6">
            <h2 id="pipeline" className="scroll-mt-6 font-serif text-[1.75rem] leading-tight font-semibold">
              The pipeline
            </h2>
            <ol className="flex flex-col">
              {steps.map((s, i) => {
                const [, n, title] = STEP.exec(s.title)!;
                const last = i === steps.length - 1;
                return (
                  <li key={s.id} id={s.id} className="relative flex scroll-mt-6 gap-4 sm:gap-5">
                    {!last && <span aria-hidden="true" className="absolute top-10 bottom-0 left-[1.1875rem] w-px bg-line" />}
                    <span
                      aria-hidden="true"
                      className="relative flex size-10 shrink-0 items-center justify-center rounded-full border border-accent bg-accent-soft font-serif text-lg font-semibold text-accent tabular-nums"
                    >
                      {n}
                    </span>
                    <div className={`flex min-w-0 flex-col gap-2 pt-1.5 ${last ? "" : "pb-8"}`}>
                      <h3 className="text-lg font-semibold">
                        <span className="sr-only">Step {n}: </span>
                        <span dangerouslySetInnerHTML={{ __html: title }} />
                      </h3>
                      <div className="prose text-base!" dangerouslySetInnerHTML={{ __html: s.html }} />
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>
        )}

        {others.map((s) => (
          <section key={s.id} aria-labelledby={s.id} className="flex flex-col gap-4">
            <h2 id={s.id} className="scroll-mt-6 font-serif text-[1.75rem] leading-tight font-semibold" dangerouslySetInnerHTML={{ __html: s.title }} />
            {s.id === "scoring" ? (
              // "**Term**: definition" items as cards: the term becomes the card's title, so drop its colon.
              <div className="prose prose-defs" dangerouslySetInnerHTML={{ __html: s.html.replace(/(<li><strong>[^<]+<\/strong>):\s*(\w?)/g, (_, term: string, c: string) => `${term} ${c.toUpperCase()}`) }} />
            ) : (
              <div className="prose" dangerouslySetInnerHTML={{ __html: s.html }} />
            )}
          </section>
        ))}

        <BankCard />
      </article>
    </div>
  );
}

function BankCard() {
  const n = fullQuestions.length;
  return (
    <Link
      href="/questions"
      className="group flex items-center justify-between gap-4 rounded-xl border border-line bg-surface p-5 no-underline shadow-sm transition hover:border-accent hover:shadow-md"
    >
      <span className="flex flex-col gap-1">
        <span className="font-serif text-xl font-semibold">Browse the question bank</span>
        <span className="text-sm leading-relaxed text-muted">
          {n > 0 ? `All ${n} questions` : "Every question"} with the answer, the exact figure and the quoted evidence. Search, filter by domain, report a problem.
        </span>
      </span>
      <span aria-hidden="true" className="text-2xl text-accent transition group-hover:translate-x-0.5">
        →
      </span>
    </Link>
  );
}
