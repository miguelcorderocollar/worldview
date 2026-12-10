/**
 * Miss size (issue #18): how far off a wrong answer was.
 *
 * Every question gets a scale. When every option parses as a number in the
 * same unit ("About 10%", "About 4x", "Fallen by about 60%"), the options are
 * ranked by that number, so a miss has a direction (too high or too low) and
 * often a ratio or difference ("about 5x too high"). Otherwise level and
 * trend questions use the written option order (options are ordered by
 * magnitude, docs/question-format.md) and give only a step distance, and
 * other comparisons ("Which is larger?") have no scale at all.
 *
 * The parser is deliberately conservative: anything it does not recognise
 * makes the whole question fall back to steps, never to a guessed number.
 */

export type Unit =
  | "pct" // a share: "About 10%", "About 1 in 3", "About half"
  | "x" // a multiple: "About 4 times as many", "About double"
  | "change" // relative change in %: "Fallen by about 60%", "It has risen"
  | "pp" // percentage points: "About 30 percentage points higher"
  | "sd" // effect size: "Small (d about 0.3)"
  | `n:${string}`; // a plain number with its unit word(s): "n:", "n:year", "n:mm per year"

export interface Parsed {
  unit: Unit;
  value: number;
  /** exact: "About 10%"; bound: "Less than 2%"; sign: "It has risen" (a direction, no size). */
  precision: "exact" | "bound" | "sign";
}

const NUM_WORDS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twenty: 20 };
const FRACTIONS: Record<string, number> = {
  half: 50,
  "a half": 50,
  "a third": 100 / 3,
  "one third": 100 / 3,
  "a quarter": 25,
  "one quarter": 25,
  "a fifth": 20,
  "one fifth": 20,
  "two-thirds": 200 / 3,
  "two thirds": 200 / 3,
  "three-quarters": 75,
  "three quarters": 75,
};
const SCALES: Record<string, number> = { thousand: 1e3, million: 1e6, billion: 1e9 };

// Leading qualifiers. "Bound" ones make the value a limit rather than a point.
const EXACT_Q = "(?:about|around|roughly|approximately|nearly|almost|close to|some)";
const BOUND_Q = "(?:less than|under|below|over|more than|above|at least|at most|a little over|just over|just under|still over|up to)";
const Q = `(?:(${BOUND_Q})|${EXACT_Q})?\\s*`;
const NUM = "(\\d+(?:\\.\\d+)?|\\.\\d+)";

const num = (s: string) => (s in NUM_WORDS ? NUM_WORDS[s] : Number(s));

function normalise(s: string): string {
  return s
    .toLowerCase()
    .replace(/[–—−]/g, "-")
    .replace(/(\d),(\d{3})\b/g, "$1$2")
    .replace(/(\d),(\d{3})\b/g, "$1$2")
    .replace(/\s+/g, " ")
    .trim();
}

const precisionOf = (bound: string | undefined, tail = ""): Parsed["precision"] => (bound || /or (more|less)$/.test(tail) ? "bound" : "exact");

const NEUTRAL = /^(?:it )?(?:is |has |was )?(?:stayed |remained )?(?:about |roughly |essentially |barely |broadly )?(?:the same|unchanged|changed|flat|no change)(?: number| share| level| amount)?$/;

/** Parse one segment of an option (no commas or parentheses). */
function parseSegment(s: string): Parsed | "neutral" | null {
  if (NEUTRAL.test(s)) return "neutral";
  let m: RegExpMatchArray | null;

  // Ranges of shares: "10% to 19%", "20% to 40%".
  if ((m = s.match(new RegExp(`^${NUM}%? (?:to|-) ${NUM}%$`)))) return { unit: "pct", value: (Number(m[1]) + Number(m[2])) / 2, precision: "exact" };
  // Shares: "About 10%", "Less than 2%", "Over 99%", "About 9 in 10 or more".
  if ((m = s.match(new RegExp(`^${Q}${NUM}%( or more| or less)?$`)))) return { unit: "pct", value: Number(m[2]), precision: precisionOf(m[1], m[3]) };
  const W = "(\\d+|one|two|three|four|five|six|seven|eight|nine|ten|twenty)";
  if ((m = s.match(new RegExp(`^${Q}${W} in ${W}( or more| or less)?$`)))) {
    const d = num(m[3]);
    if (d > 0) return { unit: "pct", value: (num(m[2]) / d) * 100, precision: precisionOf(m[1], m[4]) };
  }
  // "About half", "A little over half", "More than half", "About a quarter".
  if ((m = s.match(new RegExp(`^${Q}(${Object.keys(FRACTIONS).join("|")})( or more| or less)?$`)))) {
    return { unit: "pct", value: FRACTIONS[m[2]], precision: precisionOf(m[1], m[3]) };
  }

  // Effect sizes: "Large (d about 0.8)" reaches here as "d about 0.8".
  if ((m = s.match(new RegExp(`^d (?:(below|under|above|over|less than|more than)|about|around|=|≈) ?${NUM}$`)))) {
    return { unit: "sd", value: Number(m[2]), precision: precisionOf(m[1]) };
  }

  // Multiples: "About 4x", "Coal causes about 3 times as many deaths", "About 2-3 times as many", "About double".
  if ((m = s.match(/^(?:about |around |roughly )?(double|twice|triple|quadruple)(?: as (?:many|much|large|big|high))?$/))) {
    return { unit: "x", value: { double: 2, twice: 2, triple: 3, quadruple: 4 }[m[1]]!, precision: "exact" };
  }
  if ((m = s.match(new RegExp(`(?:^|\\b(?:about|around|roughly)\\s|^(${BOUND_Q})\\s|\\b(more than|over)\\s)(\\d+(?:\\.\\d+)?|one|two|three|four|five|six|seven|eight|nine|ten|twenty)(?:-(\\d+(?:\\.\\d+)?))?\\s?(?:x|times)(?: as (?:many|much|large|big|high|often)(?: [a-z]+)?)?$`)))) {
    const lo = num(m[3]);
    const value = m[4] ? (lo + Number(m[4])) / 2 : lo;
    return { unit: "x", value, precision: m[1] || m[2] ? "bound" : "exact" };
  }

  // Percentage points: "About 30 percentage points higher", "Fell by about 4 percentage points".
  if ((m = s.match(new RegExp(`^(?:(rose|risen|fell|fallen) by )?${Q}${NUM} percentage points?(?: (higher|lower|more|less))?$`)))) {
    const down = m[1] === "fell" || m[1] === "fallen" || m[4] === "lower" || m[4] === "less";
    return { unit: "pp", value: (down ? -1 : 1) * Number(m[3]), precision: precisionOf(m[2]) };
  }

  // Relative change.
  const change = parseChange(s);
  if (change) return change;

  // Plain numbers with an optional unit: "About 2.3", "About 60 years", "About 1.2 million", "Under 1 year".
  if ((m = s.match(new RegExp(`^${Q}${NUM}(?: (thousand|million|billion))?((?: [a-z]+){0,3})?$`)))) {
    const unitWords = (m[4] ?? "").trim();
    if (/\b(times|percent|in|to|of|than|and|or|by)\b/.test(unitWords)) return null;
    const unit = unitWords.replace(/^(\w+?)s\b/, "$1");
    return { unit: `n:${unit}`, value: Number(m[2]) * (m[3] ? SCALES[m[3]] : 1), precision: precisionOf(m[1]) };
  }
  return null;
}

const FALL = "(?:fallen|fell|dropped|declined|decreased|lower|down|cheaper)";
const RISE = "(?:risen|rose|grown|grew|increased|higher|up|more expensive)";

function changeAmount(rest: string): { value: number; precision: Parsed["precision"] } | null {
  const r = rest.trim();
  if (r === "" || r === "clearly" || r === "sharply" || r === "slightly") return { value: 0.001, precision: "sign" };
  let m: RegExpMatchArray | null;
  if ((m = r.match(new RegExp(`^(?:by )?${Q}${NUM}%( or more| or less)?$`)))) return { value: Number(m[2]), precision: precisionOf(m[1], m[3]) };
  if ((m = r.match(new RegExp(`^(?:by )?${Q}(${Object.keys(FRACTIONS).join("|")})( or more| or less)?$`)))) {
    return { value: FRACTIONS[m[2]], precision: precisionOf(m[1], m[3]) };
  }
  return null;
}

function parseChange(s: string): Parsed | null {
  let m: RegExpMatchArray | null;
  if ((m = s.match(/^(?:it )?(?:has )?(almost |nearly |more than )?halved$/))) {
    return { unit: "change", value: -50, precision: m[1] === "more than " ? "bound" : "exact" };
  }
  // "Fallen by about 60%", "It has fallen by more than half", "It is lower by about a quarter", "Risen".
  if ((m = s.match(new RegExp(`^(?:it )?(?:has |is |was )?(?:been )?(${FALL}|${RISE})\\b(.*)$`)))) {
    const sign = new RegExp(`^${FALL}$`).test(m[1]) ? -1 : 1;
    const a = changeAmount(m[2]);
    if (a) return { unit: "change", value: sign * a.value, precision: a.precision };
  }
  // "About 20% cheaper", "About 50% below the peak", "About 20% higher".
  if ((m = s.match(new RegExp(`^${Q}${NUM}% (cheaper|lower|below|less|higher|above|more)\\b(?: the peak| than before)?$`)))) {
    const sign = /cheaper|lower|below|less/.test(m[3]) ? -1 : 1;
    return { unit: "change", value: sign * Number(m[2]), precision: precisionOf(m[1]) };
  }
  if (/^at or above (?:the )?peak$/.test(s)) return { unit: "change", value: 0, precision: "bound" };
  return null;
}

/**
 * Parse an option string. Tries the text with parentheticals removed, then
 * each comma-separated part, then each parenthetical: "About 1 in 6 (18%)",
 * "Large (d about 0.8)", "About the same, around 1 mm per year".
 */
export function parseOption(option: string): Parsed | "neutral" | null {
  const s = normalise(option);
  const parens = [...s.matchAll(/\(([^)]*)\)/g)].map((m) => m[1].trim());
  const main = s.replace(/\([^)]*\)/g, " ").replace(/\s+/g, " ").trim().replace(/[.:;]$/, "");
  const parts = main.split(/\s*[,:;]\s*/).filter(Boolean);
  const candidates = [main, ...(parts.length > 1 ? parts : []), ...parens];
  let neutral = false;
  for (const c of candidates) {
    const p = parseSegment(c);
    if (p === "neutral") neutral = true;
    else if (p) return p;
  }
  return neutral ? "neutral" : null;
}

export interface Scale {
  /** "values": ranked by parsed numbers; "order": written option order; "none": unordered. */
  kind: "values" | "order" | "none";
  /** Rank of each option on the scale, 0 = lowest. Present unless kind is "none". */
  ranks?: number[];
  unit?: Unit;
  values?: Parsed[];
  /** Best estimate of the true value: from the figure when it agrees with the answer, else the answer option. */
  truth?: Parsed;
}

export interface ScaleQuestion {
  type: "level" | "trend" | "comparison";
  options: readonly string[];
  answer: number;
  figure?: string;
}

/** Parse every option; null unless they all share one unit and are distinct. */
export function parseOptions(options: readonly string[]): Parsed[] | null {
  const raw = options.map(parseOption);
  if (raw.some((p) => p === null)) return null;
  const units = new Set(raw.filter((p): p is Parsed => p !== "neutral").map((p) => p.unit));
  if (units.size !== 1) return null;
  const unit = [...units][0];
  const neutralValue = unit === "x" ? 1 : unit === "change" || unit === "pp" ? 0 : null;
  if (raw.includes("neutral") && neutralValue === null) return null;
  const parsed = raw.map((p) => (p === "neutral" ? { unit, value: neutralValue!, precision: "exact" as const } : (p as Parsed)));
  if (new Set(parsed.map((p) => p.value)).size !== parsed.length) return null;
  return parsed;
}

/**
 * The true figure, when the figure text states it in the same unit and the
 * number falls closer to the correct option than to any other option.
 */
function truthFromFigure(figure: string | undefined, values: Parsed[], answer: number): Parsed | undefined {
  if (!figure) return undefined;
  const unit = values[0].unit;
  const f = normalise(figure);
  let nums: number[] = [];
  if (unit === "pct") nums = [...f.matchAll(/(?<![\d.])(\d+(?:\.\d+)?)\s?%/g)].map((m) => Number(m[1]));
  else if (unit.startsWith("n:")) {
    const word = unit.slice(2);
    if (values.some((v) => v.value >= 1000)) return undefined; // scaled numbers ("1.2 million"): too easy to misread
    const re = word
      ? new RegExp(`(?<![\\d.])(\\d+(?:\\.\\d+)?)\\s?${word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`, "g")
      : /(?<![\d.,$])(\d+(?:\.\d+)?)(?![\d%]|\s?%)/g;
    nums = [...f.matchAll(re)].map((m) => Number(m[1]));
  } else return undefined;
  const a = values[answer].value;
  const others = values.filter((_, i) => i !== answer).map((v) => v.value);
  const hit = nums.find((n) => others.every((o) => Math.abs(n - a) < Math.abs(n - o)));
  return hit === undefined ? undefined : { unit, value: hit, precision: "exact" };
}

export function scaleOf(q: ScaleQuestion): Scale {
  const values = parseOptions(q.options);
  if (values) {
    const order = values.map((v, i) => ({ v: v.value, i })).sort((a, b) => a.v - b.v);
    const ranks = new Array<number>(values.length);
    order.forEach((o, r) => (ranks[o.i] = r));
    const truth = truthFromFigure(q.figure, values, q.answer) ?? values[q.answer];
    return { kind: "values", ranks, unit: values[0].unit, values, truth };
  }
  if (q.type === "comparison") return { kind: "none" };
  return { kind: "order", ranks: q.options.map((_, i) => i) };
}

export type MissLabel = "right" | "close" | "off" | "far" | "missed";

export interface Miss {
  label: MissLabel;
  /** Options between the pick and the answer on the scale. */
  steps?: number;
  /** steps / (options − 1): 0 = right, 1 = the opposite end of the scale. */
  distance?: number;
  /** Whether the pick was above or below the answer (only when ranked by numbers). */
  direction?: "high" | "low";
  /** "about 5x too high", "about 20 points too low", … */
  detail?: string;
}

export const MISS_LABELS: Record<MissLabel, string> = {
  right: "Right",
  close: "Close",
  off: "Off",
  far: "Far off",
  missed: "Missed",
};

function fmtRatio(r: number): string {
  if (r < 10) return `${Math.round(r)}x`;
  const p = 10 ** (Math.floor(Math.log10(r)) - 1);
  return `${Math.round(r / p) * p}x`;
}

function fmtNum(x: number): string {
  const a = Math.abs(x);
  return a >= 10 ? String(Math.round(a)) : a >= 1 ? String(Math.round(a * 10) / 10) : String(Math.round(a * 100) / 100);
}

function detailFor(pick: Parsed, truth: Parsed): { detail?: string; ratio?: number } {
  const g = pick.value;
  const t = truth.value;
  if (g === t) return {};
  const unit = truth.unit;
  if (unit === "change") {
    // Directions first: a rise picked for a fall is the headline, whatever the size.
    const gs = pick.precision === "sign" ? Math.sign(g) : Math.sign(Math.round(g));
    const ts = truth.precision === "sign" ? Math.sign(t) : Math.sign(Math.round(t));
    if (gs * ts < 0) return { detail: "wrong direction" };
    if (ts === 0) return { detail: `there was little change, not a ${gs > 0 ? "rise" : "fall"}` };
    if (gs === 0) return { detail: truth.precision === "sign" ? `it ${ts > 0 ? "rose" : "fell"}` : `it ${ts > 0 ? "rose" : "fell"} about ${fmtNum(t)}%` };
    if (pick.precision === "sign" || truth.precision === "sign") return {};
    const what = t > 0 ? "rise" : "fall";
    const more = Math.abs(g) > Math.abs(t);
    return { detail: `${more ? "overestimated" : "underestimated"} the ${what} by about ${fmtNum(g - t)} points` };
  }
  if (pick.precision === "sign" || truth.precision === "sign") return {};
  const dir = g > t ? "high" : "low";
  // A bound ("Less than 2%", "Over 99%") sits at the end of the scale, so the true gap is at least this big.
  const about = pick.precision === "bound" || truth.precision === "bound" ? "at least" : "about";
  const ratio = g > 0 && t > 0 ? Math.max(g / t, t / g) : undefined;
  if (unit === "pct") {
    if (ratio && ratio >= 2 && Math.min(g, t) < 20) return { detail: `${about} ${fmtRatio(ratio)} too ${dir}`, ratio };
    return { detail: `${about} ${fmtNum(g - t)} points too ${dir}`, ratio };
  }
  if (unit === "pp") return { detail: `${about} ${fmtNum(g - t)} points too ${dir}` };
  if (unit === "x") return ratio ? { detail: ratio >= 1.5 ? `${about} ${fmtRatio(ratio)} too ${dir}` : `a little too ${dir}`, ratio } : {};
  if (unit === "sd") return { detail: `${about} ${fmtNum(g - t)} SD too ${dir}` };
  // Plain numbers.
  const word = unit.slice(2);
  if (ratio && ratio >= 1.5) return { detail: `${about} ${fmtRatio(ratio)} too ${dir}`, ratio };
  if (word) {
    const amount = fmtNum(g - t);
    const w = /^\w+$/.test(word) && amount !== "1" ? `${word}s` : word;
    return { detail: `${about} ${amount} ${w} too ${dir}`, ratio };
  }
  return t !== 0 ? { detail: `${about} ${Math.round((Math.abs(g - t) / Math.abs(t)) * 100)}% too ${dir}`, ratio } : {};
}

/** How far off a pick was. */
export function missFor(scale: Scale, answer: number, choice: number): Miss {
  if (choice === answer) return { label: "right", steps: 0, distance: 0 };
  if (scale.kind === "none" || !scale.ranks) return { label: "missed" };
  const n = scale.ranks.length;
  const steps = Math.abs(scale.ranks[choice] - scale.ranks[answer]);
  const distance = n > 1 ? steps / (n - 1) : 1;
  let label: MissLabel = steps === 1 && n >= 3 ? "close" : distance >= 0.75 ? "far" : "off";
  const miss: Miss = { label, steps, distance };
  if (scale.kind === "values" && scale.values && scale.truth) {
    const pick = scale.values[choice];
    miss.direction = scale.ranks[choice] > scale.ranks[answer] ? "high" : "low";
    const { detail, ratio } = detailFor(pick, scale.truth);
    // Detail must agree with the direction from the ranking (the figure can sit between options).
    if (detail && !detail.includes(miss.direction === "high" ? "too low" : "too high")) miss.detail = detail;
    // Ratios trump steps: an order of magnitude is far off and 4x (3.5x and up) is never "close",
    // however few options sit in between.
    if (ratio && ratio >= 10) label = "far";
    else if (ratio && ratio >= 3.5 && label === "close") label = "off";
    miss.label = label;
  }
  return miss;
}

/** A sentence for the review list and the reveal: "Close: one option away, about 2x too high." */
export function describeMiss(m: Miss): string {
  if (m.label === "right") return "Right on.";
  if (m.label === "missed") return "Wrong pick. There is no scale between these options, so no distance.";
  const away = m.steps === 1 ? "one option away" : `${m.steps} options away`;
  const lean = m.detail ? `, ${m.detail}` : m.direction ? `, too ${m.direction}` : "";
  return `${MISS_LABELS[m.label]}: ${away}${lean}.`;
}
