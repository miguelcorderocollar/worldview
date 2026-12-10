"use client";

import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";

type Domain = { id: string; name: string; short: string; count: number };

const norm = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

/**
 * Search and domain filter for the server-rendered question list. The list
 * itself is plain HTML (readable without JS); the chips fall back to links to
 * each domain's section. With JS, the search reads the text of each card's
 * [data-s] elements (prompt, options, figure, explanation, source publishers)
 * and hides the rest with a generated style rule, so React never touches the
 * server-rendered cards. Opening /questions#<id> expands that card.
 */
export function QuestionBankFilter({ domains, children }: { domains: Domain[]; children: ReactNode }) {
  const total = domains.reduce((s, d) => s + d.count, 0);
  const [query, setQuery] = useState("");
  const [domain, setDomain] = useState("all");
  const [result, setResult] = useState<{ hidden: string[]; emptyDomains: string[]; shown: number }>({ hidden: [], emptyDomains: [], shown: total });
  const listRef = useRef<HTMLDivElement>(null);

  function apply(q: string, d: string) {
    setQuery(q);
    setDomain(d);
    const root = listRef.current;
    if (!root) return;
    const words = norm(q).split(/\s+/).filter(Boolean);
    const hidden: string[] = [];
    const visibleIn = new Map<string, number>();
    for (const el of root.querySelectorAll<HTMLElement>("[data-q]")) {
      const dom = el.closest<HTMLElement>("[data-domain]")?.dataset.domain ?? "";
      const text = norm(Array.from(el.querySelectorAll("[data-s]"), (n) => n.textContent ?? "").join(" ") + " " + (el.dataset.q ?? ""));
      const ok = (d === "all" || dom === d) && words.every((w) => text.includes(w));
      if (ok) visibleIn.set(dom, (visibleIn.get(dom) ?? 0) + 1);
      else hidden.push(el.dataset.q ?? "");
    }
    setResult({
      hidden,
      emptyDomains: domains.filter((x) => !visibleIn.has(x.id)).map((x) => x.id),
      shown: Array.from(visibleIn.values()).reduce((a, b) => a + b, 0),
    });
  }

  // /questions#<id>: clear the filters, open that card and bring it into view.
  useEffect(() => {
    const open = () => {
      const id = decodeURIComponent(location.hash.slice(1));
      const el = id ? document.getElementById(id) : null;
      if (!el?.matches("[data-q]")) return;
      apply("", "all");
      const details = el.querySelector("details");
      if (details) details.open = true;
      requestAnimationFrame(() => el.scrollIntoView({ block: "start" }));
    };
    open();
    window.addEventListener("hashchange", open);
    return () => window.removeEventListener("hashchange", open);
    // apply only reads refs and calls setters; run once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pick = (id: string) => (e: MouseEvent) => {
    e.preventDefault();
    apply(query, id);
  };

  const chip = "inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 text-sm no-underline transition";
  const on = "border-accent bg-accent-soft text-ink";
  const off = "border-line bg-surface hover:border-accent";
  const domainName = domains.find((d) => d.id === domain)?.name;
  const safe = (ids: string[]) => ids.map((id) => id.replace(/[^a-z0-9-]/g, ""));
  const rules = [
    ...safe(result.hidden).map((id) => `[data-q="${id}"]`),
    ...safe(result.emptyDomains).map((id) => `[data-domain="${id}"]`),
  ];

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-4">
        <div role="search" className="relative">
          <label htmlFor="bank-search" className="sr-only">
            Search questions
          </label>
          <svg aria-hidden="true" viewBox="0 0 16 16" className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted" fill="none" stroke="currentColor" strokeWidth="1.6">
            <circle cx="7" cy="7" r="4.5" />
            <path d="M10.5 10.5L14 14" strokeLinecap="round" />
          </svg>
          <input
            id="bank-search"
            type="search"
            value={query}
            onChange={(e) => apply(e.target.value, domain)}
            placeholder="Search questions, answers, sources…"
            autoComplete="off"
            className="min-h-12 w-full rounded-xl border border-line bg-surface pr-4 pl-10 text-base placeholder:text-muted focus:border-accent focus:outline-none focus-visible:outline-2"
          />
        </div>
        <nav aria-label="Filter by domain">
          <ul className="flex flex-wrap gap-2">
            <li>
              <a href="#bank-search" onClick={pick("all")} aria-current={domain === "all" ? "true" : undefined} className={`${chip} ${domain === "all" ? on : off}`}>
                All <span className="text-muted tabular-nums">{total}</span>
              </a>
            </li>
            {domains.map((d) => (
              <li key={d.id}>
                <a
                  href={`#d-${d.id}`}
                  onClick={pick(d.id)}
                  aria-current={domain === d.id ? "true" : undefined}
                  title={d.name}
                  className={`${chip} ${domain === d.id ? on : off}`}
                >
                  {d.short} <span className="text-muted tabular-nums">{d.count}</span>
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <p aria-live="polite" className="text-sm text-muted">
          {result.shown === total ? (
            <>
              {total} {total === 1 ? "question" : "questions"}
            </>
          ) : (
            <>
              Showing <span className="text-ink tabular-nums">{result.shown}</span> of {total} questions
              {domainName && ` in ${domainName}`}
              {query.trim() && ` matching “${query.trim()}”`}
            </>
          )}
          {(query || domain !== "all") && (
            <>
              {" · "}
              <button type="button" onClick={() => apply("", "all")} className="text-ink underline">
                Clear
              </button>
            </>
          )}
        </p>
      </div>
      {rules.length > 0 && <style>{`${rules.join(",")}{display:none}`}</style>}
      {result.shown === 0 && <p className="rounded-xl border border-line bg-surface p-6 leading-relaxed">No questions match. Try fewer or different words.</p>}
      <div ref={listRef} className="flex flex-col gap-10">
        {children}
      </div>
    </div>
  );
}
