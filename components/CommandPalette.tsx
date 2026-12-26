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
  const box = useRef<HTMLDialogElement>(null);
  const list = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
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
      box.current?.showModal(); // the browser keeps focus inside and gives it back afterwards
      input.current?.focus();
    }
  }, [open]);
  useEffect(() => list.current?.children[sel]?.scrollIntoView({ block: "nearest" }), [sel]);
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
      <button type="button" onClick={() => setOpen(true)} className="bar-btn" aria-label="Search the site">
        <svg viewBox="0 0 24 24" className="bar-icon sm:hidden" aria-hidden="true"><path d="M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM15.5 15.5 20 20" /></svg>
        <span className="max-sm:hidden">Search <kbd className="ml-1 text-xs">⌘K</kbd></span>
      </button>
      {open && (
        <dialog ref={box} aria-label="Search" className="palette" onClose={() => setOpen(false)} onClick={(e) => e.target === e.currentTarget && setOpen(false)}>
          <div className="palette-pop w-full overflow-hidden rounded-[14px] border border-chalk/20">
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
              className="w-full border-b border-chalk/15 bg-transparent px-4 py-3 text-lg outline-none placeholder:text-fog"
            />
            <div className="max-h-80 overflow-y-auto overscroll-contain p-1.5" data-rubber="y">
            <ul ref={list}>
              {results.map((r, i) => (
                <li key={r.href + r.label} className="play-li" style={{ "--i": Math.min(i, 9) } as React.CSSProperties}>
                  <button type="button" onClick={() => go(r.href)} onMouseEnter={() => setSel(i)} className={`flex w-full items-center justify-between gap-4 rounded-lg px-3 py-2 text-left ${i === sel ? "bg-chalk/12" : ""}`}>
                    <span>{r.label}</span>
                    <span className="shrink-0 text-sm text-fog">{r.hint}</span>
                  </button>
                </li>
              ))}
              {!results.length && <li className="px-3 py-4 text-fog">{items.length ? `Nothing matches "${q}".` : loaded ? "Loading pages..." : "Search could not load. Close it and try again."}</li>}
            </ul>
            </div>
          </div>
        </dialog>
      )}
    </>
  );
}
