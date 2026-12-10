import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Geist, Geist_Mono, Source_Serif_4 } from "next/font/google";
import { REPO_URL, SITE_NAME, TAGLINE, siteOrigin } from "@/lib/site";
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
            </ul>
          </nav>
        </header>
        <main id="main" className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-12">
          {children}
        </main>
        <footer className="border-t border-line text-sm text-muted">
          <div className="mx-auto flex w-full max-w-3xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-6 sm:px-6">
            <p>No accounts. No tracking. Your answers never leave your browser.</p>
            <ul className="flex gap-4">
              <li>
                <Link href="/" className="hover:text-ink">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/why" className="hover:text-ink">
                  Why
                </Link>
              </li>
              <li>
                <Link href="/methodology" className="hover:text-ink">
                  Methodology
                </Link>
              </li>
              <li>
                <a href={REPO_URL} className="hover:text-ink">
                  GitHub
                </a>
              </li>
            </ul>
          </div>
        </footer>
      </body>
    </html>
  );
}
