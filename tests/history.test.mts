import { test } from "node:test";
import assert from "node:assert/strict";
import { HISTORY_KEY, HISTORY_MAX, addEntry, clearHistory, historySnapshot, parseHistory, recordGame, type HistoryEntry } from "../lib/history";

const entry = (id: string, extra: Partial<HistoryEntry> = {}): HistoryEntry => ({
  id,
  at: "2026-12-10T10:00:00.000Z",
  test: "quick",
  total: 20,
  correct: 12,
  chimp: 6.4,
  over: 8,
  brier: 0.21,
  miss: { scored: 6, far: 2, mean: 0.5 },
  code: "AgUDAKIC0A_IAAACAQIBAAAAAAAAAQEAAAAAAAAAAAEBAQABAQIBAAAAAAAAAAA",
  ...extra,
});

class MemoryStore {
  data = new Map<string, string>();
  getItem(k: string) {
    return this.data.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    this.data.set(k, v);
  }
  removeItem(k: string) {
    this.data.delete(k);
  }
}
const throwing = {
  getItem(): string | null {
    throw new Error("SecurityError");
  },
  setItem() {
    throw new Error("QuotaExceededError");
  },
  removeItem() {
    throw new Error("SecurityError");
  },
};

test("parseHistory drops garbage, never throws", () => {
  for (const raw of [null, undefined, "", "x", "{", "{}", "42", "null", '"a"', "[1,2]", '[{"id":1}]']) {
    assert.deepEqual(parseHistory(raw as string | null), []);
  }
  const good = entry("a");
  const bad = [{ ...good, id: "" }, { ...good, correct: 21 }, { ...good, at: "not a date" }, { ...good, code: "<script>" }, { ...good, total: "20" }, { ...good, miss: { scored: "x" } }];
  assert.deepEqual(parseHistory(JSON.stringify([good, ...bad])), [good]);
  const noMiss = entry("b", { miss: undefined });
  assert.deepEqual(parseHistory(JSON.stringify([noMiss])), [JSON.parse(JSON.stringify(noMiss))]);
});

test("addEntry puts the newest first, dedupes by id and caps the list", () => {
  let list: HistoryEntry[] = [];
  for (let i = 0; i < HISTORY_MAX + 5; i++) list = addEntry(list, entry(`g${i}`));
  assert.equal(list.length, HISTORY_MAX);
  assert.equal(list[0].id, `g${HISTORY_MAX + 4}`);
  list = addEntry(list, entry("g10", { correct: 1 }));
  assert.equal(list.filter((e) => e.id === "g10").length, 1);
  assert.equal(list[0].correct, 1);
});

test("recordGame and clearHistory with working storage", () => {
  const store = new MemoryStore();
  assert.equal(historySnapshot(store)?.entries.length, 0);
  assert.ok(recordGame(entry("a"), store));
  assert.ok(recordGame(entry("a"), store), "saving twice is fine");
  assert.ok(recordGame(entry("b"), store));
  const snap = historySnapshot(store);
  assert.deepEqual(snap?.entries.map((e) => e.id), ["b", "a"]);
  assert.equal(historySnapshot(store), snap, "stable snapshot while unchanged");
  assert.ok(JSON.parse(store.getItem(HISTORY_KEY)!).length === 2);
  assert.ok(clearHistory(store));
  assert.equal(store.getItem(HISTORY_KEY), null);
  assert.deepEqual(historySnapshot(store)?.entries, []);
});

test("blocked or missing storage is a quiet no-op", () => {
  assert.equal(recordGame(entry("a"), throwing), false);
  assert.equal(clearHistory(throwing), false);
  assert.equal(historySnapshot(throwing), null);
  assert.equal(recordGame(entry("a"), null), false);
  assert.equal(historySnapshot(null), null);
  // Corrupt data is replaced rather than crashing.
  const store = new MemoryStore();
  store.setItem(HISTORY_KEY, "{not json");
  assert.ok(recordGame(entry("a"), store));
  assert.deepEqual(parseHistory(store.getItem(HISTORY_KEY)).map((e) => e.id), ["a"]);
});
