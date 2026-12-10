import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import { SampleBanner } from "@/components/SampleBanner";
import { TestRunner } from "@/components/TestRunner";
import { bankGenerated, isSampleBank, questions } from "@/lib/bank";
import { TESTS, testBySlug } from "@/lib/site";

export function generateStaticParams() {
  return TESTS.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: PageProps<"/test/[slug]">): Promise<Metadata> {
  const t = testBySlug((await params).slug);
  return t ? { title: `${t.name} test (${t.length} questions)` } : {};
}

export default function TestPage({ params }: PageProps<"/test/[slug]">) {
  // Params are read inside Suspense so every /test link shares one prefetched shell.
  return (
    <Suspense fallback={<div className="min-h-[60vh]" />}>
      <Test params={params} />
    </Suspense>
  );
}

async function Test({ params }: { params: PageProps<"/test/[slug]">["params"] }) {
  const t = testBySlug((await params).slug);
  if (!t) notFound();
  if (questions.length < t.length) {
    return (
      <div className="flex flex-col gap-4">
        <h1 className="font-serif text-3xl font-semibold">The {t.name} test isn&apos;t ready yet</h1>
        <p className="leading-relaxed text-muted">
          It needs {t.length} questions and the bank has {questions.length} so far. Every question is sourced and checked before it ships.
        </p>
        <p>
          <Link href="/" className="underline">
            Back to the tests
          </Link>
        </p>
      </div>
    );
  }
  return (
    <>
      {isSampleBank && <SampleBanner />}
      <TestRunner slug={t.slug} name={t.name} length={t.length} questions={questions} bankStamp={`${bankGenerated}:${questions.length}`} />
    </>
  );
}
