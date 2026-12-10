"use client";

import { useState, type ReactNode } from "react";

/**
 * Progressive enhancement over the grouped source list: without JS every
 * group shows (and the jump links work); with JS a select narrows it down.
 */
export function DomainFilter({ domains, children }: { domains: { id: string; name: string; count: number }[]; children: ReactNode }) {
  const [value, setValue] = useState("all");
  const shown = value === "all" ? domains.reduce((s, d) => s + d.count, 0) : (domains.find((d) => d.id === value)?.count ?? 0);
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-3">
        <label htmlFor="domain-filter" className="text-sm text-muted">
          Show
        </label>
        <select
          id="domain-filter"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className="min-h-11 rounded-lg border border-line bg-surface px-3 text-sm"
        >
          <option value="all">All domains</option>
          {domains.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name} ({d.count})
            </option>
          ))}
        </select>
        <span aria-live="polite" className="text-sm text-muted">
          {shown} {shown === 1 ? "question" : "questions"}
        </span>
      </div>
      {value !== "all" && <style>{`[data-domain]:not([data-domain="${value.replace(/[^a-z-]/g, "")}"]){display:none}`}</style>}
      {children}
    </div>
  );
}
