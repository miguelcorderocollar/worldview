import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Geist, Geist_Mono, Source_Serif_4 } from "next/font/google";
import { REPO_URL, SITE_NAME, TAGLINE, siteOrigin } from "@/lib/site";
import { PrivacyNote } from "@/components/PrivacyNote";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const serif = Source_Serif_4({ variable: "--font-serif", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin()),
  title: { default: `${SITE_NAME}: ${TAGLINE}`, template: `%s · ${SITE_NAME}` },
  description: "A short, sourced test of whether your gut sense of the world's magnitudes, trends and differences matches the data. No accounts, nothing stored.",
  openGraph: { siteName: SITE_NAME, type: "website" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#faf9f6" },
    { media: "(prefers-color-scheme: dark)", color: "#121416" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} ${serif.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-surface focus:px-3 focus:py-2">
          Skip to content
        </a>
        <header className="border-b border-line">
          <nav aria-label="Main" className="mx-auto flex w-full max-w-3xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
            <Link href="/" className="font-serif text-lg font-semibold tracking-tight no-underline">
              {SITE_NAME}
            </Link>
            <ul className="flex items-center gap-1 text-sm text-muted sm:gap-3">
              <li>
                <Link href="/why" className="rounded-md px-2 py-2 hover:text-ink">
                  Why
                </Link>
              </li>
              <li>
                <Link href="/methodology" className="rounded-md px-2 py-2 hover:text-ink">
                  Methodology
                </Link>
              </li>
              <li className="hidden sm:list-item">
                <Link href="/questions" className="rounded-md px-2 py-2 hover:text-ink">
                  Questions
                </Link>
              </li>
              <li className="flex">
                <PrivacyNote />
              </li>
              <li className="flex">
                <a
                  href={REPO_URL}
                  aria-label="Source on GitHub"
                  className="inline-flex size-9 items-center justify-center rounded-md hover:text-ink"
                >
                  <svg aria-hidden="true" viewBox="0 0 16 16" className="size-[18px]" fill="currentColor">
                    <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
                  </svg>
                </a>
              </li>
            </ul>
          </nav>
        </header>
        <main id="main" className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-12">
          {children}
        </main>
      </body>
    </html>
  );
}
