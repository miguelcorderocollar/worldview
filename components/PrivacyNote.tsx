"use client";

import { useEffect, useId, useRef, useState } from "react";

const MESSAGE = "No accounts. No tracking. Your answers never leave your browser.";

/** Lock icon that reveals the privacy note on hover, keyboard focus or tap. */
export function PrivacyNote() {
  const [open, setOpen] = useState(false);
  const id = useId();
  const root = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const onPointer = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open]);

  return (
    <span
      ref={root}
      className="relative inline-flex"
      // Hover only for mice: touch fires enter/leave around a tap, which would close it again.
      onPointerEnter={(e) => e.pointerType === "mouse" && setOpen(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && setOpen(false)}
    >
      <button
        type="button"
        aria-label="Privacy"
        aria-describedby={id}
        onClick={() => setOpen(true)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        className="inline-flex size-9 items-center justify-center rounded-md text-muted hover:text-ink"
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <rect x="4.5" y="10.5" width="15" height="10" rx="2" />
          <path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" />
        </svg>
      </button>
      <span
        id={id}
        role="tooltip"
        className={`absolute top-full right-0 z-40 mt-2 w-60 rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink shadow-md ${open ? "" : "hidden"}`}
      >
        {MESSAGE}
      </span>
    </span>
  );
}
