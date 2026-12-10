export const SITE_NAME = "Worldview";
export const TAGLINE = "How accurate is your mental model of the world?";
export const REPO_URL = "https://github.com/miguelcorderocollar/worldview";

/** Absolute origin for metadata and share links built on the server. */
export function siteOrigin(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;
  if (explicit) return explicit.replace(/\/$/, "");
  if (process.env.VERCEL_ENV === "production" && process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return "http://localhost:3000";
}

export const TESTS = [
  { slug: "quick", name: "Quick", length: 20, minutes: 5 },
  { slug: "standard", name: "Standard", length: 50, minutes: 12 },
  { slug: "full", name: "Full", length: 100, minutes: 25 },
] as const;

export type TestSlug = (typeof TESTS)[number]["slug"];
export const testBySlug = (slug: string) => TESTS.find((t) => t.slug === slug);
