"use client";

import { useState, type MouseEvent, type ReactNode } from "react";

/**
 * One control for browsing the source list by domain. The chips are links to
 * each domain's section, so without JS they jump to it; with JS they filter
 * the list to that domain instead ("All" shows everything again).
 */
export function DomainFilter({ domains, children }: { domains: { id: string; name: string; count: number }[]; children: ReactNode }) {
  const [value, setValue] = useState("all");
  const total = domains.reduce((s, d) => s + d.count, 0);
  const shown = value === "all" ? total : (domains.find((d) => d.id === value)?.count ?? 0);
  const chip = "inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 text-sm no-underline transition";
  const on = "border-accent bg-accent-soft text-ink";
  const off = "border-line bg-surface hover:border-accent";

  const pick = (id: string) => (e: MouseEvent) => {
    e.preventDefault();
    setValue(id);
  };

  return (
    <div className="flex flex-col gap-6">
      <nav aria-label="Filter by domain" className="flex flex-col gap-3">
        <ul className="flex flex-wrap gap-2">
          <li>
            <a href="#sources-h" onClick={pick("all")} aria-current={value === "all" ? "true" : undefined} className={`${chip} ${value === "all" ? on : off}`}>
              All <span className="text-muted tabular-nums">{total}</span>
            </a>
          </li>
          {domains.map((d) => (
            <li key={d.id}>
              <a href={`#d-${d.id}`} onClick={pick(d.id)} aria-current={value === d.id ? "true" : undefined} className={`${chip} ${value === d.id ? on : off}`}>
                {d.name} <span className="text-muted tabular-nums">{d.count}</span>
              </a>
            </li>
          ))}
        </ul>
        <p aria-live="polite" className="text-sm text-muted">
          Showing {shown} {shown === 1 ? "question" : "questions"}
          {value !== "all" && ` in ${domains.find((d) => d.id === value)?.name}`}
        </p>
      </nav>
      {value !== "all" && <style>{`[data-domain]:not([data-domain="${value.replace(/[^a-z-]/g, "")}"]){display:none}`}</style>}
      {children}
    </div>
  );
}
