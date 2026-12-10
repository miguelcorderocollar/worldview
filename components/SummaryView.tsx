import { DOMAINS } from "@/lib/domains";
import { CONFIDENCE_LEVELS, accuracy, calibrationVerdict, meanMissDistance, missLean, missVerdict, overconfidence, pct, type MissSummary, type Summary } from "@/lib/scoring";

/**
 * The result summary: score vs chimp, calibration, miss size, per-domain breakdown.
 * Shared by the taker's result view and the public /r/<code> page, so it
 * renders only what the share link carries. No hooks: works on the server.
 */
export function SummaryView({ summary, you = true, guessStated }: { summary: Summary; you?: boolean; guessStated?: number }) {
  const acc = accuracy(summary);
  const chimpShare = summary.chimp / summary.total;
  const over = overconfidence(summary);
  const diff = summary.correct - summary.chimp;
  const subject = you ? "You" : "They";

  return (
    <div className="flex flex-col gap-10">
      <section aria-labelledby="score-h" className="flex flex-col gap-4">
        <h2 id="score-h" className="sr-only">
          Score
        </h2>
        <p className="flex items-baseline gap-3">
          <span className="font-serif text-6xl font-semibold tabular-nums sm:text-7xl">
            {summary.correct}
            <span className="text-3xl text-muted sm:text-4xl">/{summary.total}</span>
          </span>
          <span className="text-xl text-muted tabular-nums">{pct(acc)} right</span>
        </p>
        <ScoreBar acc={acc} chimp={chimpShare} />
        <p className="leading-relaxed">
          A chimp picking at random would expect <strong className="tabular-nums">{summary.chimp.toFixed(1)}</strong> ({pct(chimpShare)}).{" "}
          {Math.abs(diff) < 0.5
            ? `${subject} tied with the chimp.`
            : diff > 0
              ? `${subject} beat the chimp by ${diff.toFixed(1)} questions.`
              : `The chimp wins by ${(-diff).toFixed(1)} questions. On these questions intuition is often worse than chance: that is the point.`}
        </p>
      </section>

      <section aria-labelledby="cal-h" className="flex flex-col gap-4">
        <h2 id="cal-h" className="font-serif text-2xl font-semibold">
          Calibration
        </h2>
        <p className="leading-relaxed">
          <strong>{calibrationVerdict(over)}</strong>
          {": "}
          {you ? "you said you were" : "they said they were"} <span className="tabular-nums">{pct(summary.meanConfidence)}</span> sure on
          average and were right <span className="tabular-nums">{pct(acc)}</span> of the time
          {Math.abs(over) >= 1 && (
            <>
              {" "}
              (<span className="tabular-nums">{over > 0 ? `+${over}` : over}</span> points {over > 0 ? "overconfident" : "underconfident"})
            </>
          )}
          .
        </p>
        <CalibrationChart summary={summary} guessStated={guessStated} />
        <p className="text-sm leading-relaxed text-muted">
          Brier score <strong className="text-ink tabular-nums">{summary.brier.toFixed(3)}</strong>: the average squared gap between stated
          confidence and what happened. 0 is perfect; always saying 50% scores 0.250. Lower is better.
        </p>
      </section>

      {summary.miss && <MissSection miss={summary.miss} wrong={summary.total - summary.correct} you={you} />}

      <section aria-labelledby="dom-h" className="flex flex-col gap-4">
        <h2 id="dom-h" className="font-serif text-2xl font-semibold">
          By domain
        </h2>
        <DomainBreakdown summary={summary} />
      </section>
    </div>
  );
}

function ScoreBar({ acc, chimp }: { acc: number; chimp: number }) {
  return (
    <div className="flex flex-col gap-1.5" aria-hidden="true">
      <div className="relative h-3 rounded-full bg-track">
        <div className="h-3 rounded-full bg-accent" style={{ width: `${acc * 100}%` }} />
        <div className="absolute -top-1 h-5 w-0.5 bg-chimp" style={{ left: `calc(${chimp * 100}% - 1px)` }} />
      </div>
      <div className="relative h-4 text-xs text-muted">
        <span className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: `${Math.min(92, Math.max(8, chimp * 100))}%` }}>
          <span className="text-chimp">▲</span> chimp
        </span>
      </div>
    </div>
  );
}

function CalibrationChart({ summary, guessStated }: { summary: Summary; guessStated?: number }) {
  const rows = CONFIDENCE_LEVELS.map((l, i) => ({ ...l, ...summary.levels[i] })).filter((r) => r.n > 0);
  if (!rows.length) return null;
  return (
    <div className="flex flex-col gap-3">
      <table className="w-full border-collapse text-sm">
        <caption className="sr-only">Hit rate by stated confidence</caption>
        <thead className="text-left text-xs text-muted">
          <tr>
            <th scope="col" className="pb-2 font-medium">
              Stated confidence
            </th>
            <th scope="col" className="pb-2 font-medium">
              <span className="sr-only">Hit rate chart</span>
            </th>
            <th scope="col" className="pb-2 text-right font-medium">
              Right
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const stated = r.stated ?? guessStated;
            const rate = r.hits / r.n;
            return (
              <tr key={r.id} className="border-t border-line">
                <th scope="row" className="py-2.5 pr-3 text-left align-middle font-normal whitespace-nowrap">
                  {r.label}
                  <span className="block text-xs text-muted tabular-nums">
                    {stated === undefined ? "chance" : pct(stated)} · {r.n} {r.n === 1 ? "answer" : "answers"}
                  </span>
                </th>
                <td className="w-full py-2.5 align-middle">
                  <div className="relative h-2.5 rounded-full bg-track" aria-hidden="true">
                    <div className="h-2.5 rounded-full bg-accent" style={{ width: `${rate * 100}%` }} />
                    {stated !== undefined && (
                      <div className="absolute -top-1 h-[18px] w-0.5 bg-ink" style={{ left: `calc(${Math.min(stated, 1) * 100}% - 1px)` }} />
                    )}
                  </div>
                </td>
                <td className="py-2.5 pl-3 text-right align-middle whitespace-nowrap tabular-nums">
                  {pct(rate)}
                  <span className="block text-xs text-muted">
                    {r.hits}/{r.n}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-hidden="true">
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-4 rounded-full bg-accent" /> share right
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-3 w-0.5 bg-ink" /> stated confidence (a calibrated bar ends at the line)
        </span>
      </p>
    </div>
  );
}

function DomainBreakdown({ summary }: { summary: Summary }) {
  const rows = DOMAINS.map((d) => ({ ...d, ...summary.domains[d.id] })).filter((r) => r.n > 0);
  return (
    <table className="w-full border-collapse text-sm">
      <caption className="sr-only">Correct answers by domain</caption>
      <tbody>
        {rows.map((r) => (
          <tr key={r.id} className="border-t border-line first:border-t-0">
            <th scope="row" className="py-2 pr-3 text-left font-normal sm:whitespace-nowrap">
              {r.name}
            </th>
            <td className="w-2/5 py-2 align-middle sm:w-1/2">
              <div className="h-2.5 rounded-full bg-track" aria-hidden="true">
                <div className="h-2.5 rounded-full bg-accent" style={{ width: `${(r.hits / r.n) * 100}%` }} />
              </div>
            </td>
            <td className="py-2 pl-3 text-right whitespace-nowrap tabular-nums">
              {r.hits}/{r.n}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function MissSection({ miss, wrong, you }: { miss: MissSummary; wrong: number; you: boolean }) {
  const verdict = missVerdict(miss);
  const mean = meanMissDistance(miss);
  const lean = missLean(miss);
  const unscaled = wrong - miss.scored;
  const they = you ? "you" : "they";
  const segments = [
    { key: "close", label: "close", n: miss.close, cls: "bg-chimp/45" },
    { key: "off", label: "off", n: miss.off, cls: "bg-chimp" },
    { key: "far", label: "far off", n: miss.far, cls: "bg-bad" },
  ];
  return (
    <section aria-labelledby="miss-h" className="flex flex-col gap-4">
      <h2 id="miss-h" className="font-serif text-2xl font-semibold">
        How far off
      </h2>
      {wrong === 0 ? (
        <p className="leading-relaxed">No misses at all, so nothing to measure. Impressive.</p>
      ) : !verdict || mean === null ? (
        <p className="leading-relaxed">
          Every miss was on an either-or question, where there is no scale to be close or far on.
        </p>
      ) : (
        <>
          <p className="leading-relaxed">
            <strong>{verdict}</strong>
            {": "}
            of {miss.scored} {miss.scored === 1 ? "miss" : "misses"} on a scale, <span className="tabular-nums">{miss.close}</span> {miss.close === 1 ? "was" : "were"} close
            and <span className="tabular-nums">{miss.far}</span> far off. Being wrong by 10% and by 10x are not the same mistake.
          </p>
          <div className="flex flex-col gap-1.5">
            <div className="flex h-3 overflow-hidden rounded-full bg-track" aria-hidden="true">
              {segments.map((s) => s.n > 0 && <div key={s.key} className={`h-3 ${s.cls}`} style={{ width: `${(s.n / miss.scored) * 100}%` }} />)}
            </div>
            <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
              {segments.map((s) => (
                <span key={s.key} className="flex items-center gap-1.5">
                  <span aria-hidden="true" className={`inline-block h-2.5 w-4 rounded-full ${s.cls}`} />
                  <span className="tabular-nums">{s.n}</span> {s.label}
                </span>
              ))}
            </p>
          </div>
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl border border-line bg-surface p-3">
              <dt className="text-muted">Average miss</dt>
              <dd className="font-serif text-2xl font-semibold tabular-nums">{pct(mean)}</dd>
              <dd className="text-xs text-muted">of the way across the answer scale</dd>
            </div>
            <div className="rounded-xl border border-line bg-surface p-3">
              <dt className="text-muted">Far off</dt>
              <dd className="font-serif text-2xl font-semibold tabular-nums">{pct(miss.far / miss.scored)}</dd>
              <dd className="text-xs text-muted">of misses on a scale</dd>
            </div>
          </dl>
          {lean !== null && (
            <p className="leading-relaxed">
              {lean === "high"
                ? `When ${they} missed, ${they} mostly guessed too high`
                : lean === "low"
                  ? `When ${they} missed, ${they} mostly guessed too low`
                  : "No clear lean: misses went both ways"}{" "}
              (<span className="tabular-nums">{miss.high}</span> too high, <span className="tabular-nums">{miss.low}</span> too low).
            </p>
          )}
          <p className="text-sm leading-relaxed text-muted">
            Distance counts the options between the pick and the answer, scaled so the far end of the scale is 100%. A miss of
            10x or more is always far off.
            {unscaled > 0 && ` ${unscaled} ${unscaled === 1 ? "miss" : "misses"} on either-or questions ${unscaled === 1 ? "has" : "have"} no scale and ${unscaled === 1 ? "is" : "are"} not counted.`}
          </p>
        </>
      )}
    </section>
  );
}
