import type { Metadata } from "next";
import Link from "next/link";
import { readDoc } from "@/lib/docs";

const doc = readDoc("manifesto.md");

export const metadata: Metadata = {
  title: doc?.title ?? "Why this matters",
  description: doc?.description,
};

export default function WhyPage() {
  return (
    <article className="flex flex-col gap-10">
      {doc ? <div className="prose" dangerouslySetInnerHTML={{ __html: doc.html }} /> : <h1 className="font-serif text-4xl font-semibold">Why this matters</h1>}
      <p>
        <Link href="/" className="inline-flex min-h-12 items-center rounded-xl bg-accent px-6 font-semibold text-on-accent no-underline">
          Take the test
        </Link>
      </p>
    </article>
  );
}
