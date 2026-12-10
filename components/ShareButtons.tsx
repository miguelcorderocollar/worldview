"use client";

import { useState, useSyncExternalStore } from "react";

const noop = () => () => {};
/** True when the browser has the Web Share API (mostly mobile, Safari, Chromium on Windows/ChromeOS). */
const useCanShare = () => useSyncExternalStore(noop, () => typeof navigator.share === "function", () => false);

export function ShareButtons({ url, text, title }: { url: string; text: string; title: string }) {
  const canShare = useCanShare();
  const [status, setStatus] = useState("");

  async function nativeShare() {
    try {
      await navigator.share({ title, text, url });
    } catch (e) {
      // AbortError = the person closed the share sheet; nothing to report.
      if ((e as Error).name !== "AbortError") copy();
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setStatus("Link copied");
    } catch {
      setStatus("Copy failed: select the link above and copy it");
    }
    window.setTimeout(() => setStatus(""), 4000);
  }

  const enc = encodeURIComponent;
  const intents = [
    { name: "X", href: `https://x.com/intent/post?text=${enc(text)}&url=${enc(url)}` },
    { name: "WhatsApp", href: `https://wa.me/?text=${enc(`${text} ${url}`)}` },
    { name: "LinkedIn", href: `https://www.linkedin.com/sharing/share-offsite/?url=${enc(url)}` },
  ];

  const btn =
    "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-line bg-surface px-4 text-sm font-medium no-underline transition hover:border-accent";

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2 rounded-lg border border-line bg-sunk p-1.5 pl-3">
        <input
          readOnly
          value={url}
          aria-label="Your result link"
          onFocus={(e) => e.currentTarget.select()}
          className="min-w-0 flex-1 bg-transparent font-mono text-xs text-muted outline-none sm:text-sm"
        />
        <button type="button" onClick={copy} className="min-h-10 shrink-0 rounded-md bg-accent px-4 text-sm font-semibold text-on-accent">
          Copy link
        </button>
      </div>
      <div className="flex flex-wrap gap-2">
        {canShare && (
          <button type="button" onClick={nativeShare} className={`${btn} border-accent font-semibold`}>
            <ShareIcon /> Share…
          </button>
        )}
        {intents.map((i) => (
          <a key={i.name} href={i.href} target="_blank" rel="noopener noreferrer" className={btn}>
            {i.name}
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        ))}
      </div>
      <p aria-live="polite" className="min-h-5 text-sm text-good">
        {status}
      </p>
    </div>
  );
}

function ShareIcon() {
  return (
    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 3v13M7 8l5-5 5 5M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5" />
    </svg>
  );
}
