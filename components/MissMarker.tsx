import { MISS_LABELS, type Miss, type MissLabel } from "@/lib/miss";

/** Text colour per miss size; always paired with a word, never colour alone. */
export const MISS_TONE: Record<MissLabel, string> = {
  right: "text-good",
  close: "text-chimp",
  off: "text-bad",
  far: "text-bad",
  missed: "text-bad",
};

/**
 * "How far off" marker for one question: the options as dots from low to
 * high, the answer ringed, the pick filled. Unordered comparisons show only
 * the word.
 */
export function MissMarker({ miss, ranks, answer, choice }: { miss: Miss; ranks?: number[]; answer: number; choice: number }) {
  const n = ranks?.length ?? 0;
  const a = ranks?.[answer];
  const c = ranks?.[choice];
  return (
    <span className="flex shrink-0 flex-col items-end gap-1">
      <span className={`text-xs font-semibold whitespace-nowrap ${MISS_TONE[miss.label]}`}>{MISS_LABELS[miss.label]}</span>
      {n > 1 && a !== undefined && c !== undefined && miss.label !== "missed" && (
        <span className="flex items-center gap-1" aria-hidden="true">
          {Array.from({ length: n }, (_, i) => {
            const isAnswer = i === a;
            const isPick = i === c;
            let cls = "h-1.5 w-1.5 bg-track";
            if (isAnswer && isPick) cls = "h-2.5 w-2.5 bg-good";
            else if (isAnswer) cls = "h-2.5 w-2.5 border-2 border-good";
            else if (isPick) cls = miss.label === "close" ? "h-2.5 w-2.5 bg-chimp" : "h-2.5 w-2.5 bg-bad";
            return <span key={i} className={`inline-block rounded-full ${cls}`} />;
          })}
        </span>
      )}
    </span>
  );
}
