/**
 * Local history of past games (issue #19).
 *
 * A compact summary of each finished test is kept in this browser's
 * localStorage and nowhere else: nothing is uploaded, so the "no stored
 * results" rule holds. Every storage access is wrapped in try/catch, so
 * private mode, blocked storage or a full quota only mean no history.
 */

export const HISTORY_KEY = "worldview:history:v1";
export const HISTORY_MAX = 50;
const CHANGE_EVENT = "worldview:history";

export interface HistoryEntry {
  /** Unique per finished run, so a re-render or a second save doesn't duplicate it. */
  id: string;
  /** ISO timestamp of when the test was finished. */
  at: string;
  /** Test slug: quick, standard or full. */
  test: string;
  total: number;
  correct: number;
  /** Chimp baseline (expected correct by chance). */
  chimp: number;
  /** Overconfidence in percentage points (positive = overconfident). */
  over: number;
  brier: number;
  /** Miss size: misses on a scale, far-off ones, and the mean distance (0–1). */
  miss?: { scored: number; far: number; mean: number };
  /** Share code for /r/<code>. */
  code: string;
}

const isNum = (x: unknown): x is number => typeof x === "number" && Number.isFinite(x);
const isStr = (x: unknown, max = 200): x is string => typeof x === "string" && x.length > 0 && x.length <= max;

function validEntry(e: unknown): e is HistoryEntry {
  if (!e || typeof e !== "object") return false;
  const r = e as Record<string, unknown>;
  if (!isStr(r.id) || !isStr(r.at, 40) || !isStr(r.test, 40) || !isStr(r.code, 100)) return false;
  if (!/^[A-Za-z0-9_-]+$/.test(r.code)) return false;
  if (Number.isNaN(Date.parse(r.at))) return false;
  if (![r.total, r.correct, r.chimp, r.over, r.brier].every(isNum)) return false;
  if ((r.total as number) < 1 || (r.correct as number) < 0 || (r.correct as number) > (r.total as number)) return false;
  if (r.miss !== undefined) {
    const m = r.miss as Record<string, unknown>;
    if (!m || typeof m !== "object" || ![m.scored, m.far, m.mean].every(isNum)) return false;
  }
  return true;
}

/** Parse stored history. Bad JSON or bad entries are dropped, never thrown. */
export function parseHistory(raw: string | null | undefined): HistoryEntry[] {
  if (!raw) return [];
  try {
    const data = JSON.parse(raw) as unknown;
    if (!Array.isArray(data)) return [];
    return data.filter(validEntry).slice(0, HISTORY_MAX);
  } catch {
    return [];
  }
}

/** Newest first, no duplicate ids, at most HISTORY_MAX entries. */
export function addEntry(list: readonly HistoryEntry[], entry: HistoryEntry, max = HISTORY_MAX): HistoryEntry[] {
  return [entry, ...list.filter((e) => e.id !== entry.id)].slice(0, max);
}

type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;

function storage(): Store | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null; // accessing localStorage itself can throw when storage is blocked
  }
}

function notify() {
  try {
    window.dispatchEvent(new Event(CHANGE_EVENT));
  } catch {
    /* no window */
  }
}

/** Save a finished game. Returns false when storage is unavailable. */
export function recordGame(entry: HistoryEntry, store: Store | null = storage()): boolean {
  if (!store) return false;
  try {
    const list = parseHistory(store.getItem(HISTORY_KEY));
    if (list.some((e) => e.id === entry.id)) return true;
    store.setItem(HISTORY_KEY, JSON.stringify(addEntry(list, entry)));
    notify();
    return true;
  } catch {
    return false;
  }
}

export function clearHistory(store: Store | null = storage()): boolean {
  if (!store) return false;
  try {
    store.removeItem(HISTORY_KEY);
    notify();
    return true;
  } catch {
    return false;
  }
}

/** A snapshot for useSyncExternalStore: null while storage is unavailable. */
export type HistorySnapshot = { entries: HistoryEntry[] } | null;

let lastRaw: string | null | undefined;
let lastSnap: HistorySnapshot = null;

export function historySnapshot(store: Store | null = storage()): HistorySnapshot {
  if (!store) return null;
  let raw: string | null;
  try {
    raw = store.getItem(HISTORY_KEY);
  } catch {
    return null;
  }
  // Same raw string → same object, as useSyncExternalStore requires.
  if (raw !== lastRaw || !lastSnap) {
    lastRaw = raw;
    lastSnap = { entries: parseHistory(raw) };
  }
  return lastSnap;
}

export function subscribeHistory(onChange: () => void): () => void {
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === HISTORY_KEY) onChange();
  };
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}
