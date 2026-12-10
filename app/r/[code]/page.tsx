import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { SummaryView } from "@/components/SummaryView";
import { accuracy, pct } from "@/lib/scoring";
import { decodeSummary } from "@/lib/share-code";
import { SAMPLE_CODE } from "./sample";

// Result links are decoded from the URL; one sample is prerendered at build
// time to validate the route, others render on first request and are cached.
export function generateStaticParams() {
  return [{ code: SAMPLE_CODE }];
}

export async function generateMetadata({ params }: PageProps<"/r/[code]">): Promise<Metadata> {
  const { code } = await params;
  const s = decodeSummary(code);
  if (!s) return { title: "Invalid result link", robots: { index: false } };
  const title = `${s.correct}/${s.total} on Worldview`;
  const description = `${pct(accuracy(s))} right; a chimp picking at random gets ${s.chimp.toFixed(1)}. How accurate is your picture of the world?`;
  return {
    title,
    description,
    robots: { index: false },
    openGraph: { title, description, url: `/r/${code}` },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default function ResultPage({ params }: PageProps<"/r/[code]">) {
  return (
    <Suspense fallback={<div className="min-h-[60vh]" />}>
      <Result params={params} />
    </Suspense>
  );
}

async function Result({ params }: { params: PageProps<"/r/[code]">["params"] }) {
  const { code } = await params;
  const s = decodeSummary(code);
  if (!s) {
    return (
      <div className="flex flex-col gap-4">
        <h1 className="font-serif text-3xl font-semibold">This result link doesn&apos;t work</h1>
        <p className="max-w-prose leading-relaxed text-muted">
          It may have been cut off or changed when it was copied. Result links hold only a score summary, so there&apos;s nothing to
          recover, but you can take the test yourself.
        </p>
        <p>
          <Link href="/" className="inline-flex min-h-12 items-center rounded-xl bg-accent px-6 font-semibold text-on-accent no-underline">
            Take the test
          </Link>
        </p>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-12">
      <header className="flex flex-col gap-2">
        <p className="text-sm text-muted">A shared Worldview result · {s.total} questions</p>
        <h1 className="font-serif text-3xl font-semibold sm:text-4xl">How accurate is their picture of the world?</h1>
        <p className="sr-only">
          Score: {s.correct} of {s.total}. Random guessing would expect {s.chimp.toFixed(1)}.
        </p>
      </header>
      <SummaryView summary={s} you={false} />
      <aside className="flex flex-col items-start gap-4 rounded-xl border border-line bg-surface p-6">
        <h2 className="font-serif text-2xl font-semibold">How would you do?</h2>
        <p className="leading-relaxed text-muted">Short, sourced questions on the world&apos;s magnitudes, trends and differences. Nothing is stored.</p>
        <Link href="/" className="inline-flex min-h-12 items-center rounded-xl bg-accent px-6 font-semibold text-on-accent no-underline">
          Take the test
        </Link>
      </aside>
    </div>
  );
}
