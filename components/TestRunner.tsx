"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { DOMAINS } from "@/lib/domains";
import type { ClientQuestion } from "@/lib/schema";
import { recordGame } from "@/lib/history";
import { describeMiss, missFor, scaleOf, type Scale } from "@/lib/miss";
import { CONFIDENCE_LEVELS, meanMissDistance, overconfidence, statedProbability, summarize, type ConfidenceLevel } from "@/lib/scoring";
import { selectQuestions } from "@/lib/select";
import { encodeSummary, shareText } from "@/lib/share-code";
import { MissMarker, MISS_TONE } from "./MissMarker";
import { PastGames } from "./PastGames";
import { ShareButtons } from "./ShareButtons";
import { SummaryView } from "./SummaryView";

type Phase = "answer" | "confidence" | "reveal";
interface Answer {
  choice: number;
  confidence: ConfidenceLevel;
}
interface Run {
  v: 1;
  /** Identifies this run in the local history (absent in runs saved before #19). */
  id?: string;
  bank: string;
  ids: string[];
  index: number;
  answers: Answer[];
  choice: number | null;
  phase: Phase;
  done: boolean;
}

const noopSubscribe = () => () => {};
const domainName = (id: string) => DOMAINS.find((d) => d.id === id)?.name ?? id;
const storageKey = (slug: string) => `worldview:run:${slug}`;
const newRunId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
const scaleCache = new WeakMap<ClientQuestion, Scale>();
/** The question's answer scale for miss size (lib/miss.ts), computed once per question. */
function scaleFor(q: ClientQuestion): Scale {
  let s = scaleCache.get(q);
  if (!s) scaleCache.set(q, (s = scaleOf(q)));
  return s;
}

/**
 * Survives an accidental reload of the tab (sessionStorage is per-tab and
 * cleared when the tab closes). Nothing is sent anywhere.
 */
function load(slug: string, bankStamp: string, byId: Map<string, ClientQuestion>): Run | null {
  try {
    const raw = sessionStorage.getItem(storageKey(slug));
    if (!raw) return null;
    const r = JSON.parse(raw) as Run;
    if (r.v !== 1 || r.bank !== bankStamp || !r.ids.every((id) => byId.has(id))) return null;
    // Only an unfinished test survives a reload; opening a length again after
    // finishing it draws a fresh test.
    if (r.done) return null;
    if (r.answers.length > r.ids.length || r.index >= r.ids.length) return null;
    return r;
  } catch {
    return null;
  }
}

function save(slug: string, run: Run) {
  try {
    sessionStorage.setItem(storageKey(slug), JSON.stringify(run));
  } catch {
    /* private mode or quota: the run just won't survive a reload */
  }
}

export function TestRunner({ slug, name, length, questions, bankStamp }: { slug: string; name: string; length: number; questions: ClientQuestion[]; bankStamp: string }) {
  const byId = useMemo(() => new Map(questions.map((q) => [q.id, q])), [questions]);
  const [run, setRun] = useState<Run | null>(null);

  const fresh = useCallback(
    (): Run => ({
      v: 1,
      id: newRunId(),
      bank: bankStamp,
      ids: selectQuestions(questions, length).map((q) => q.id),
      index: 0,
      answers: [],
      choice: null,
      phase: "answer",
      done: false,
    }),
    [bankStamp, questions, length],
  );

  // Selection is random, so it happens after hydration, never during SSR.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time client-only init (random draw / sessionStorage)
    setRun(load(slug, bankStamp, byId) ?? fresh());
  }, [slug, bankStamp, byId, fresh]);

  useEffect(() => {
    if (run) save(slug, run);
  }, [slug, run]);

  if (!run) {
    return <div className="min-h-[60vh]" aria-busy="true" aria-label="Loading the test" />;
  }

  const restart = () => {
    setRun(fresh());
    window.scrollTo({ top: 0 });
  };

  if (run.done) {
    return <Results run={run} byId={byId} slug={slug} name={name} onRestart={restart} />;
  }
  return <QuestionStep key={run.index} run={run} setRun={setRun} q={byId.get(run.ids[run.index])!} />;
}

function QuestionStep({ run, setRun, q }: { run: Run; setRun: (r: Run) => void; q: ClientQuestion }) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const revealRef = useRef<HTMLDivElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const confRef = useRef<HTMLDivElement>(null);
  const confHeadingRef = useRef<HTMLHeadingElement>(null);
  const total = run.ids.length;
  const answered = run.answers[run.index];
  const isLast = run.index === total - 1;

  const choose = useCallback(
    (i: number) => {
      if (run.phase === "reveal") return;
      setRun({ ...run, choice: i, phase: "confidence" });
    },
    [run, setRun],
  );
  const confide = useCallback(
    (c: ConfidenceLevel) => {
      if (run.phase !== "confidence" || run.choice === null) return;
      const answers = [...run.answers];
      answers[run.index] = { choice: run.choice, confidence: c };
      setRun({ ...run, answers, phase: "reveal" });
    },
    [run, setRun],
  );
  const next = useCallback(() => {
    if (run.phase !== "reveal") return;
    if (isLast) setRun({ ...run, done: true, choice: null });
    else setRun({ ...run, index: run.index + 1, choice: null, phase: "answer" });
  }, [run, setRun, isLast]);

  // Focus the new question for keyboard and screen reader users (the
  // component is keyed by index, so this runs once per question).
  useEffect(() => {
    if (run.index > 0) {
      headingRef.current?.focus({ preventScroll: true });
      window.scrollTo({ top: 0 });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const into = (el: HTMLElement | null) => {
      if (!el) return;
      const r = el.getBoundingClientRect();
      if (r.bottom > window.innerHeight) el.scrollIntoView({ block: r.height > window.innerHeight * 0.8 ? "start" : "end", behavior: smooth ? "smooth" : "auto" });
    };
    if (run.phase === "confidence") {
      // Tell keyboard and screen reader users the next step: focus the
      // "How sure are you?" heading; Tab then reaches the four levels.
      confHeadingRef.current?.focus({ preventScroll: true });
      into(confRef.current);
    }
    if (run.phase === "reveal") {
      nextRef.current?.focus({ preventScroll: true });
      into(revealRef.current);
    }
  }, [run.phase]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.target instanceof Element && e.target.closest("input, textarea, select, [contenteditable]")) return;
      const n = Number(e.key);
      if (run.phase === "answer" && n >= 1 && n <= q.options.length) {
        e.preventDefault();
        choose(n - 1);
      } else if (run.phase === "confidence" && n >= 1 && n <= 4) {
        e.preventDefault();
        confide((n - 1) as ConfidenceLevel);
      } else if (run.phase === "confidence" && (e.key === "Escape" || e.key === "Backspace")) {
        e.preventDefault();
        setRun({ ...run, choice: null, phase: "answer" });
      } else if (run.phase === "reveal" && (e.key === "ArrowRight" || e.key.toLowerCase() === "n")) {
        e.preventDefault();
        next();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [run, q.options.length, choose, confide, next, setRun]);

  const revealed = run.phase === "reveal" && answered;
  const choice = revealed ? answered.choice : run.choice;
  const right = revealed && answered.choice === q.answer;

  return (
    <div className="flex flex-col gap-6">
      <Progress index={run.index} total={total} done={run.phase === "reveal"} />

      <section aria-labelledby="q-prompt" className="flex flex-col gap-5">
        <p className="text-sm text-muted">{domainName(q.domain)}</p>
        <h1 id="q-prompt" ref={headingRef} tabIndex={-1} className="font-serif text-2xl leading-snug font-semibold text-balance outline-none sm:text-3xl">
          {q.prompt}
        </h1>

        <ol className="flex flex-col gap-2.5" aria-label="Options">
          {q.options.map((opt, i) => {
            const picked = choice === i;
            const isAnswer = i === q.answer;
            let tone = "border-line bg-surface hover:border-accent";
            if (!revealed && picked) tone = "border-accent bg-accent-soft ring-1 ring-accent";
            if (revealed && isAnswer) tone = "border-good bg-good-soft ring-1 ring-good";
            else if (revealed && picked) tone = "border-bad bg-bad-soft";
            else if (revealed) tone = "border-line bg-surface opacity-70";
            return (
              <li key={i}>
                <button
                  type="button"
                  onClick={() => choose(i)}
                  disabled={!!revealed}
                  aria-pressed={picked}
                  className={`flex min-h-14 w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-base transition disabled:cursor-default sm:text-lg ${tone}`}
                >
                  <span className="kbd-hint h-6 w-6 shrink-0 items-center justify-center rounded border border-line font-mono text-xs text-muted">{i + 1}</span>
                  <span className="flex-1">{opt}</span>
                  {revealed && isAnswer && (
                    <span className="flex shrink-0 items-center gap-1 text-sm font-semibold text-good">
                      <Check /> Answer
                    </span>
                  )}
                  {revealed && picked && !isAnswer && (
                    <span className="flex shrink-0 items-center gap-1 text-sm font-semibold text-bad">
                      <Cross /> Yours
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ol>
      </section>

      {run.phase === "confidence" && (
        <div ref={confRef} className="animate-rise flex flex-col gap-3" role="group" aria-labelledby="conf-h">
          <h2 id="conf-h" ref={confHeadingRef} tabIndex={-1} className="font-medium outline-none">
            How sure are you?
            <span className="kbd-hint ml-2 text-sm font-normal text-muted">keys 1–4 · Esc to change answer</span>
          </h2>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {CONFIDENCE_LEVELS.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => confide(c.id)}
                className="flex min-h-16 flex-col items-center justify-center rounded-xl border border-line bg-surface px-2 py-2 transition hover:border-accent"
              >
                <span className="font-medium">{c.label}</span>
                <span className="text-sm text-muted tabular-nums">{Math.round(statedProbability(c.id, q.options.length) * 100)}%</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {run.phase === "answer" && (
        <p className="kbd-hint text-sm text-muted">Press 1–{q.options.length} to answer.</p>
      )}

      <div aria-live="polite" ref={revealRef} className="scroll-mt-4">
        {revealed && (
          <div className="animate-rise flex flex-col gap-4 rounded-xl border border-line bg-surface p-5 sm:p-6">
            <p className={`flex items-center gap-2 text-lg font-semibold ${right ? "text-good" : "text-bad"}`}>
              {right ? <Check /> : <Cross />}
              {right ? "Right." : "Not quite."}
            </p>
            {!right && <p className="-mt-2">The answer is “{q.options[q.answer]}”.</p>}
            {!right && answered && <RevealMiss q={q} choice={answered.choice} />}
            <p className="font-serif text-xl leading-snug">
              {q.figure} <span className="text-base text-muted">({q.figure_year})</span>
            </p>
            <p className="leading-relaxed">{q.explanation}</p>
            {q.causal_claim === "contested" && (
              <p className="rounded-lg bg-sunk px-3 py-2 text-sm leading-relaxed">
                Why this difference exists is debated. This question tests only the measured figure.
              </p>
            )}
            <div className="flex flex-col gap-2 border-t border-line pt-4">
              <h2 className="text-sm font-semibold tracking-wide text-muted uppercase">Why people get this wrong</h2>
              {q.misconception.opposite ? (
                <ul className="flex flex-col gap-2 leading-relaxed">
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
                <p className="leading-relaxed">{q.misconception.belief}</p>
              )}
            </div>
            <p className="border-t border-line pt-4 text-sm leading-relaxed text-muted">
              Source:{" "}
              <a href={q.source.url} target="_blank" rel="noopener noreferrer" className="text-ink underline">
                {q.source.publisher}, {q.source.title} ({q.source.year})
              </a>
            </p>
          </div>
        )}
      </div>

      {revealed && (
        <div className="flex items-center gap-4">
          <button
            ref={nextRef}
            type="button"
            onClick={next}
            className="min-h-12 flex-1 rounded-xl bg-accent px-6 text-base font-semibold text-on-accent sm:flex-none"
          >
            {isLast ? "See your results" : "Next question"}
          </button>
          <span className="kbd-hint text-sm text-muted">Enter or N</span>
        </div>
      )}
    </div>
  );
}

function Progress({ index, total, done }: { index: number; total: number; done: boolean }) {
  const value = index + (done ? 1 : 0);
  return (
    <div className="flex items-center gap-3 text-sm text-muted">
      <span className="tabular-nums whitespace-nowrap">
        Question {index + 1} of {total}
      </span>
      <div
        role="progressbar"
        aria-label="Progress"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={value}
        className="h-1.5 flex-1 overflow-hidden rounded-full bg-sunk"
      >
        <div className="h-full rounded-full bg-accent transition-[width] duration-300" style={{ width: `${(value / total) * 100}%` }} />
      </div>
    </div>
  );
}

function RevealMiss({ q, choice }: { q: ClientQuestion; choice: number }) {
  const miss = missFor(scaleFor(q), q.answer, choice);
  if (miss.label === "missed") return null;
  return <p className={`-mt-2 text-sm font-medium ${MISS_TONE[miss.label]}`}>{describeMiss(miss)}</p>;
}

function Results({ run, byId, slug, name, onRestart }: { run: Run; byId: Map<string, ClientQuestion>; slug: string; name: string; onRestart: () => void }) {
  const qs = run.ids.map((id) => byId.get(id)!);
  const misses = qs.map((q, i) => {
    const a = run.answers[i];
    return a ? missFor(scaleFor(q), q.answer, a.choice) : undefined;
  });
  const records = qs.map((q, i) => ({
    domain: q.domain,
    optionCount: q.options.length,
    correct: run.answers[i]?.choice === q.answer,
    confidence: run.answers[i]?.confidence ?? 0,
    miss: misses[i],
  }));
  const summary = summarize(records);
  const guesses = records.filter((r) => r.confidence === 0);
  const guessStated = guesses.length ? guesses.reduce((s, r) => s + 1 / r.optionCount, 0) / guesses.length : undefined;
  const code = encodeSummary(summary);
  const origin = useSyncExternalStore(noopSubscribe, () => window.location.origin, () => "");
  const url = `${origin}/r/${code}`;
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, []);

  // Keep a compact summary on this device only (issue #19). The id makes it
  // idempotent across re-renders; older runs without one use the code.
  const runId = run.id ?? `${code}-${run.ids[0]}`;
  useEffect(() => {
    const m = summary.miss;
    const mean = m ? meanMissDistance(m) : null;
    recordGame({
      id: runId,
      at: new Date().toISOString(),
      test: slug,
      total: summary.total,
      correct: summary.correct,
      chimp: Math.round(summary.chimp * 100) / 100,
      over: overconfidence(summary),
      brier: Math.round(summary.brier * 10000) / 10000,
      miss: m && mean !== null ? { scored: m.scored, far: m.far, mean: Math.round(mean * 1000) / 1000 } : undefined,
      code,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per finished run
  }, [runId]);

  return (
    <div className="flex flex-col gap-12">
      <header className="flex flex-col gap-2">
        <p className="text-sm text-muted">{name} test · your result</p>
        <h1 ref={headingRef} tabIndex={-1} className="font-serif text-3xl font-semibold outline-none sm:text-4xl">
          How your picture of the world compares
        </h1>
      </header>

      <SummaryView summary={summary} guessStated={guessStated} />

      <section aria-labelledby="share-h" className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-5 sm:p-6">
        <h2 id="share-h" className="font-serif text-2xl font-semibold">
          Share your result
        </h2>
        <p className="text-sm text-muted">The link carries only your scores above, never your answers.</p>
        {origin && <ShareButtons url={url} title="My Worldview result" text={shareText(summary)} />}
      </section>

      <section aria-labelledby="review-h" className="flex flex-col gap-4">
        <h2 id="review-h" className="font-serif text-2xl font-semibold">
          Your answers
        </h2>
        <ol className="flex flex-col gap-2">
          {qs.map((q, i) => {
            const a = run.answers[i];
            const ok = a?.choice === q.answer;
            const miss = misses[i];
            return (
              <li key={q.id}>
                <details className="group rounded-xl border border-line bg-surface">
                  <summary className="flex min-h-12 cursor-pointer list-none items-start gap-3 p-4">
                    <span className={`mt-0.5 shrink-0 ${ok ? "text-good" : "text-bad"}`}>
                      {ok ? <Check /> : <Cross />}
                      <span className="sr-only">{ok ? "Right" : "Wrong"}</span>
                    </span>
                    <span className="flex-1 leading-snug">{q.prompt}</span>
                    {a && miss && !ok && <MissMarker miss={miss} ranks={scaleFor(q).ranks} answer={q.answer} choice={a.choice} />}
                    <span aria-hidden="true" className="text-muted transition group-open:rotate-90">
                      ›
                    </span>
                  </summary>
                  <div className="flex flex-col gap-2 border-t border-line px-4 py-3 text-sm leading-relaxed">
                    <p>
                      <span className="text-muted">You said: </span>
                      {a ? q.options[a.choice] : "—"}
                      {a && <span className="text-muted"> ({CONFIDENCE_LEVELS[a.confidence].label.toLowerCase()})</span>}
                    </p>
                    {!ok && (
                      <p>
                        <span className="text-muted">Answer: </span>
                        {q.options[q.answer]}
                      </p>
                    )}
                    {!ok && miss && <p className={`font-medium ${MISS_TONE[miss.label]}`}>{describeMiss(miss)}</p>}
                    <p>
                      {q.figure} ({q.figure_year}). {q.explanation}
                    </p>
                    <p className="text-muted">
                      Source:{" "}
                      <a href={q.source.url} target="_blank" rel="noopener noreferrer" className="text-ink underline">
                        {q.source.publisher}, {q.source.title} ({q.source.year})
                      </a>
                      {" · "}
                      <Link href={`/questions#${q.id}`} className="text-ink underline">
                        All sources and evidence
                      </Link>
                    </p>
                  </div>
                </details>
              </li>
            );
          })}
        </ol>
      </section>

      <PastGames currentId={runId} />

      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={onRestart} className="min-h-12 rounded-xl bg-accent px-6 font-semibold text-on-accent">
          Take it again
        </button>
        <Link href="/" className="inline-flex min-h-12 items-center rounded-xl border border-line px-6 font-medium no-underline hover:border-accent">
          Choose another test
        </Link>
      </div>
    </div>
  );
}

function Check() {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

function Cross() {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
      <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />
    </svg>
  );
}
