"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { clearHistory, historySnapshot, subscribeHistory, type HistorySnapshot } from "@/lib/history";
import { calibrationVerdict, pct } from "@/lib/scoring";
import { testBySlug } from "@/lib/site";

const serverSnapshot = (): HistorySnapshot | undefined => undefined;
const clientSnapshot = (): HistorySnapshot | undefined => historySnapshot();

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
  } catch {
    return iso.slice(0, 10);
  }
}

/**
 * "Your past games": read from this browser's localStorage only.
 * Renders nothing on the server, and nothing on home when there is no history.
 */
export function PastGames({ currentId, hideWhenEmpty = false }: { currentId?: string; hideWhenEmpty?: boolean }) {
  const snap = useSyncExternalStore(subscribeHistory, clientSnapshot, serverSnapshot);
  const [confirming, setConfirming] = useState(false);

  if (snap === undefined) return null; // server render / before hydration
  if (snap === null) {
    if (hideWhenEmpty) return null;
    return (
      <section aria-labelledby="past-h" className="flex flex-col gap-2">
        <h2 id="past-h" className="font-serif text-2xl font-semibold">
          Your past games
        </h2>
        <p className="text-sm leading-relaxed text-muted">
          This browser blocks local storage (private mode or a privacy setting), so past games can&apos;t be kept here. Your result
          link above still works.
        </p>
      </section>
    );
  }
  const entries = snap.entries;
  if (entries.length === 0 && hideWhenEmpty) return null;

  return (
    <section aria-labelledby="past-h" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="past-h" className="font-serif text-2xl font-semibold">
          Your past games
        </h2>
        <p className="text-sm text-muted">Stored only on this device, never uploaded.</p>
      </div>
      {entries.length === 0 ? (
        <p className="text-sm text-muted">No games saved yet.</p>
      ) : (
        <ol className="flex flex-col divide-y divide-line rounded-xl border border-line bg-surface">
          {entries.map((e) => {
            const name = testBySlug(e.test)?.name ?? e.test;
            const current = e.id === currentId;
            return (
              <li key={e.id}>
                <Link
                  href={`/r/${e.code}`}
                  aria-current={current ? "true" : undefined}
                  className="flex min-h-14 flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 no-underline hover:bg-sunk"
                >
                  <span className="flex min-w-36 flex-col">
                    <span className="font-medium">
                      {name}
                      {current && <span className="ml-2 rounded-full bg-accent-soft px-2 py-0.5 text-xs font-semibold text-accent">this game</span>}
                    </span>
                    <span className="text-xs text-muted">{formatDate(e.at)}</span>
                  </span>
                  <span className="font-serif text-xl font-semibold tabular-nums">
                    {e.correct}/{e.total}
                    <span className="ml-1.5 font-sans text-sm font-normal text-muted">{pct(e.correct / e.total)}</span>
                  </span>
                  <span className="flex flex-1 flex-col text-xs text-muted sm:text-sm">
                    <span>
                      {calibrationVerdict(e.over)} ({e.over > 0 ? `+${e.over}` : e.over} pts)
                    </span>
                    {e.miss && e.miss.scored > 0 && (
                      <span>
                        {e.miss.far} far off · average miss {pct(e.miss.mean)}
                      </span>
                    )}
                  </span>
                  <span aria-hidden="true" className="text-muted">
                    ›
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      )}
      {entries.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 text-sm">
          {confirming ? (
            <>
              <span>
                Delete all {entries.length} saved {entries.length === 1 ? "game" : "games"} from this device?
              </span>
              <button
                type="button"
                onClick={() => {
                  clearHistory();
                  setConfirming(false);
                }}
                className="min-h-10 rounded-lg border border-bad px-3 font-medium text-bad"
              >
                Yes, clear
              </button>
              <button type="button" onClick={() => setConfirming(false)} className="min-h-10 rounded-lg border border-line px-3">
                Cancel
              </button>
            </>
          ) : (
            <button type="button" onClick={() => setConfirming(true)} className="min-h-10 rounded-lg border border-line px-3 hover:border-accent">
              Clear history
            </button>
          )}
        </div>
      )}
    </section>
  );
}
