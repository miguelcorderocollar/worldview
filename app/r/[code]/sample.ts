import type { Miss } from "@/lib/miss";
import { summarize, type AnswerRecord } from "@/lib/scoring";
import { encodeSummary } from "@/lib/share-code";
import { DOMAIN_IDS } from "@/lib/domains";

const MISSES: Miss[] = [
  { label: "close", steps: 1, distance: 1 / 3, direction: "high" },
  { label: "far", steps: 3, distance: 1, direction: "high" },
  { label: "off", steps: 2, distance: 2 / 3, direction: "low" },
  { label: "missed" },
];

/** A plausible Quick-test result, used to prerender and validate /r/[code] at build time. */
const answers: AnswerRecord[] = Array.from({ length: 20 }, (_, i) => ({
  domain: DOMAIN_IDS[i % DOMAIN_IDS.length],
  optionCount: 3 + (i % 2),
  correct: i % 3 !== 0,
  confidence: ((i * 7) % 4) as AnswerRecord["confidence"],
  miss: i % 3 === 0 ? MISSES[(i / 3) % MISSES.length] : undefined,
}));

export const SAMPLE_CODE = encodeSummary(summarize(answers));
