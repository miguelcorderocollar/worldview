import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { DOMAINS } from "@/lib/domains";
import { accuracy, calibrationVerdict, overconfidence, pct } from "@/lib/scoring";
import { decodeSummary } from "@/lib/share-code";
import { SAMPLE_CODE } from "./sample";

export const alt = "A Worldview result: score, comparison with random guessing, and calibration";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export function generateStaticParams() {
  return [{ code: SAMPLE_CODE }];
}

// Geist Regular + Bold (OFL, assets/fonts): the default OG font has no bold
// weight, so fontWeight 700 would otherwise render regular.
const fontDir = join(process.cwd(), "assets", "fonts");
const [regular, bold] = await Promise.all([readFile(join(fontDir, "Geist-Regular.ttf")), readFile(join(fontDir, "Geist-Bold.ttf"))]);
const options = {
  ...size,
  fonts: [
    { name: "Geist", data: regular, weight: 400 as const, style: "normal" as const },
    { name: "Geist", data: bold, weight: 700 as const, style: "normal" as const },
  ],
};

const C = { bg: "#faf9f6", ink: "#1a1c1e", muted: "#565c63", line: "#e2ded6", sunk: "#d9d4ca", accent: "#1f4e79", chimp: "#8a5a12" };

export default async function Image({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const s = decodeSummary(code);

  if (!s) {
    return new ImageResponse(
      (
        <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 80, background: C.bg, color: C.ink, fontFamily: "Geist" }}>
          <div style={{ fontSize: 40, color: C.muted }}>Worldview</div>
          <div style={{ fontSize: 76, fontWeight: 700, marginTop: 16 }}>How accurate is your mental model of the world?</div>
        </div>
      ),
      options,
    );
  }

  const acc = accuracy(s);
  const chimpShare = s.chimp / s.total;
  const over = overconfidence(s);
  const domains = DOMAINS.filter((d) => s.domains[d.id].n > 0);

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", padding: "64px 80px", background: C.bg, color: C.ink, fontFamily: "Geist" }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 30, color: C.muted }}>
          <span style={{ color: C.ink, fontWeight: 700 }}>Worldview</span>
          <span>How accurate is your picture of the world?</span>
        </div>

        <div style={{ display: "flex", alignItems: "baseline", marginTop: 28 }}>
          <span style={{ fontSize: 140, fontWeight: 700, lineHeight: 1 }}>{s.correct}</span>
          <span style={{ fontSize: 68, color: C.muted, lineHeight: 1 }}>/{s.total}</span>
          <span style={{ fontSize: 44, color: C.muted, marginLeft: 32 }}>{`${pct(acc)} right`}</span>
        </div>

        <div style={{ display: "flex", position: "relative", height: 22, marginTop: 28, background: C.sunk, borderRadius: 11 }}>
          <div style={{ display: "flex", width: `${acc * 100}%`, height: 22, background: C.accent, borderRadius: 11 }} />
          <div style={{ display: "flex", position: "absolute", left: `${chimpShare * 100}%`, top: -8, width: 5, height: 38, background: C.chimp }} />
        </div>

        <div style={{ display: "flex", flexDirection: "column", marginTop: 24, fontSize: s.miss && s.miss.scored > 0 ? 30 : 34, gap: 8 }}>
          <span style={{ display: "flex" }}>
            <span style={{ color: C.chimp, marginRight: 12 }}>▲</span>
            {`A chimp picking at random gets ${s.chimp.toFixed(1)}`}
          </span>
          <span style={{ display: "flex" }}>
            {`Calibration: ${calibrationVerdict(over).toLowerCase()} (${over > 0 ? `+${over}` : over} pts) · Brier ${s.brier.toFixed(2)}`}
          </span>
          {s.miss && s.miss.scored > 0 && (
            <span style={{ display: "flex" }}>{`How far off: ${s.miss.close} close · ${s.miss.off} off · ${s.miss.far} far off`}</span>
          )}
        </div>

        <div style={{ display: "flex", marginTop: "auto", gap: 8, alignItems: "flex-end", height: 44 }}>
          {domains.map((d) => {
            const r = s.domains[d.id].hits / s.domains[d.id].n;
            return (
              <div key={d.id} style={{ display: "flex", flex: 1, height: 44, background: C.sunk, borderRadius: 6, alignItems: "flex-end", overflow: "hidden" }}>
                {r > 0 && <div style={{ display: "flex", width: "100%", height: `${r * 100}%`, background: C.accent }} />}
              </div>
            );
          })}
        </div>
        <div style={{ display: "flex", marginTop: 8, fontSize: 20, color: C.muted }}>{`Share right in each of the ${domains.length} domains`}</div>
      </div>
    ),
    options,
  );
}
