"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

type Item = { label: string; hint: string; href: string };

export function CommandPalette() {
  const [items, setItems] = useState<Item[]>([]);
  const [loaded, setLoaded] = useState(false);
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  useEffect(() => {
    if (open && !loaded) {
      setLoaded(true);
      fetch("/search-index.json").then((r) => r.json()).then(setItems).catch(() => setLoaded(false));
    }
    if (open) {
      setQ("");
      setSel(0);
      setTimeout(() => input.current?.focus(), 0);
    }
  }, [open]);
  const results = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return items.slice(0, 12);
    return items.filter((i) => i.label.toLowerCase().includes(s) || i.hint.toLowerCase().includes(s)).slice(0, 12);
  }, [q, items]);
  const go = (href: string) => {
    setOpen(false);
    router.push(href);
  };
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="pointer-coarse:min-h-11 pointer-coarse:inline-flex pointer-coarse:items-center whitespace-nowrap rounded-full border border-chalk/25 px-3 py-1 text-sm text-fog hover:text-chalk" aria-label="Search the site">
        Search <kbd className="ml-1 hidden text-xs sm:inline">⌘K</kbd>
      </button>
      {open && (
        <div role="dialog" aria-modal="true" aria-label="Search" className="fixed inset-0 z-50 grid place-items-start bg-black/60 p-4 pt-24" onClick={() => setOpen(false)}>
          <div className="palette-pop mx-auto w-full max-w-xl rounded-lg border border-chalk/20 bg-pitch overlay-solid shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <input
              ref={input}
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setSel(0);
              }}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown") {
                  e.preventDefault();
                  setSel((s) => Math.min(results.length - 1, s + 1));
                }
                if (e.key === "ArrowUp") {
                  e.preventDefault();
                  setSel((s) => Math.max(0, s - 1));
                }
                if (e.key === "Enter" && results[sel]) go(results[sel].href);
              }}
              placeholder="Search managers, players, pages, seasons"
              className="w-full rounded-t-lg border-b border-chalk/15 bg-transparent px-4 py-3 text-lg outline-none placeholder:text-fog"
            />
            <ul className="max-h-80 overflow-y-auto p-2">
              {results.map((r, i) => (
                <li key={r.href + r.label} className="play-li" style={{ "--i": Math.min(i, 9) } as React.CSSProperties}>
                  <button type="button" onClick={() => go(r.href)} onMouseEnter={() => setSel(i)} className={`play-card flex w-full items-center justify-between rounded px-3 py-2 text-left ${i === sel ? "sel bg-bulb/20" : ""}`}>
                    <span>{r.label}</span>
                    <span className="play-tag text-sm text-fog">{r.hint}</span>
                  </button>
                </li>
              ))}
              {!results.length && <li className="px-3 py-4 text-fog">Nothing found.</li>}
            </ul>
          </div>
        </div>
      )}
    </>
  );
}
