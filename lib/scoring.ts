import { DOMAIN_IDS, type DomainId } from "./domains";

/**
 * Confidence levels for the chosen answer. "Just guessing" means chance for
 * that question (1 / number of options). "Certain" is shown as 100% but
 * scored as 0.99 so a confident miss costs a lot without making the Brier
 * score degenerate.
 */
export const CONFIDENCE_LEVELS = [
  { id: 0, label: "Just guessing", short: "Guessing", stated: null },
  { id: 1, label: "Somewhat sure", short: "Somewhat", stated: 0.6 },
  { id: 2, label: "Fairly sure", short: "Fairly", stated: 0.8 },
  { id: 3, label: "Certain", short: "Certain", stated: 1 },
] as const;

export type ConfidenceLevel = 0 | 1 | 2 | 3;
export const CERTAIN_SCORED_AS = 0.99;

/** Stated probability that the chosen answer is right, as shown to the taker. */
export function statedProbability(level: ConfidenceLevel, optionCount: number): number {
  const s = CONFIDENCE_LEVELS[level].stated;
  return s === null ? 1 / optionCount : s;
}

/** Probability used for the Brier score (certain → 0.99). */
export function scoredProbability(level: ConfidenceLevel, optionCount: number): number {
  return level === 3 ? CERTAIN_SCORED_AS : statedProbability(level, optionCount);
}

export interface AnswerRecord {
  domain: DomainId;
  optionCount: number;
  correct: boolean;
  confidence: ConfidenceLevel;
}

export interface LevelStat {
  n: number;
  hits: number;
}

/**
 * Everything the results and share pages show. This is exactly what the
 * share link carries (see share-code.ts), so it holds no question ids.
 */
export interface Summary {
  total: number;
  correct: number;
  /** Expected number correct when picking at random: Σ 1/options. */
  chimp: number;
  /** Mean stated confidence, 0–1 (certain counts as 100%). */
  meanConfidence: number;
  /** Mean Brier score of the chosen answer, 0 (perfect) – 1. */
  brier: number;
  domains: Record<DomainId, LevelStat>;
  levels: [LevelStat, LevelStat, LevelStat, LevelStat];
}

export function summarize(answers: readonly AnswerRecord[]): Summary {
  const domains = Object.fromEntries(DOMAIN_IDS.map((d) => [d, { n: 0, hits: 0 }])) as Summary["domains"];
  const levels: Summary["levels"] = [
    { n: 0, hits: 0 },
    { n: 0, hits: 0 },
    { n: 0, hits: 0 },
    { n: 0, hits: 0 },
  ];
  let correct = 0;
  let chimp = 0;
  let stated = 0;
  let brier = 0;
  for (const a of answers) {
    const hit = a.correct ? 1 : 0;
    correct += hit;
    chimp += 1 / a.optionCount;
    stated += statedProbability(a.confidence, a.optionCount);
    brier += (scoredProbability(a.confidence, a.optionCount) - hit) ** 2;
    const d = domains[a.domain];
    d.n++;
    d.hits += hit;
    levels[a.confidence].n++;
    levels[a.confidence].hits += hit;
  }
  const total = answers.length;
  return {
    total,
    correct,
    chimp,
    meanConfidence: total ? stated / total : 0,
    brier: total ? brier / total : 0,
    domains,
    levels,
  };
}

export const accuracy = (s: Pick<Summary, "total" | "correct">) => (s.total ? s.correct / s.total : 0);

/** Mean stated confidence minus accuracy, in percentage points. Positive = overconfident. */
export const overconfidence = (s: Pick<Summary, "total" | "correct" | "meanConfidence">) =>
  Math.round((s.meanConfidence - accuracy(s)) * 100);

export function calibrationVerdict(points: number): string {
  if (points >= 15) return "Strongly overconfident";
  if (points >= 6) return "Overconfident";
  if (points <= -15) return "Strongly underconfident";
  if (points <= -6) return "Underconfident";
  return "Well calibrated";
}

export const pct = (x: number) => `${Math.round(x * 100)}%`;
