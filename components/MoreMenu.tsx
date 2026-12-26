"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { move } from "@/lib/feel";

type Group = { title: string; href: string; links: [string, string][] };
type P = { x: number; y: number };

const cross = (p: P, a: P, b: P) => (p.x - b.x) * (a.y - b.y) - (a.x - b.x) * (p.y - b.y);
export function inTriangle(p: P, a: P, b: P, c: P) {
  const d = [cross(p, a, b), cross(p, b, c), cross(p, c, a)];
  return !(d.some((x) => x < 0) && d.some((x) => x > 0));
}

/** "All pages": the five sections, with every page of the chosen one beside them (below it on a phone). */
export function MoreMenu({ groups }: { groups: Group[] }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState(0);
  const btn = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const last = useRef<P | null>(null);
  const timer = useRef(0);

  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => !panel.current?.contains(e.target as Node) && !btn.current?.contains(e.target as Node) && setOpen(false);
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      btn.current?.focus();
    };
    document.addEventListener("pointerdown", down);
    document.addEventListener("keydown", key);
    return () => {
      clearTimeout(timer.current);
      document.removeEventListener("pointerdown", down);
      document.removeEventListener("keydown", key);
    };
  }, [open]);
  // It grows out of the button that opened it.
  useLayoutEffect(() => {
    const el = panel.current, b = btn.current?.getBoundingClientRect();
    if (!open || !el || !b) return;
    const r = el.getBoundingClientRect();
    el.style.transformOrigin = `${b.left + b.width / 2 - r.left}px ${b.bottom - r.top}px`;
    move(el, [{ opacity: 0, transform: "scale(0.9)" }, { opacity: 1, transform: "none" }], 180);
  }, [open]);

  // The safe triangle: while the mouse is heading for the page list, crossing another section on the way does not switch to it.
  const hover = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || !window.matchMedia("(min-width: 640px)").matches) return;
    const point = { x: e.clientX, y: e.clientY }, from = last.current ?? point;
    last.current = point;
    clearTimeout(timer.current);
    const i = Number((e.target as Element).closest<HTMLElement>("[data-section]")?.dataset.section ?? -1);
    if (i < 0 || i === at) return;
    const pane = panel.current?.querySelector(".menu-pages.on")?.getBoundingClientRect();
    if (pane && inTriangle(point, from, { x: pane.left, y: pane.top - 8 }, { x: pane.left, y: pane.bottom + 8 })) timer.current = window.setTimeout(() => setAt(i), 280);
    else setAt(i);
  };
  const keys = (e: React.KeyboardEvent) => {
    const tabs = [...panel.current!.querySelectorAll<HTMLElement>("[data-section]")], i = tabs.indexOf(e.target as HTMLElement);
    if (i >= 0 && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
      e.preventDefault();
      const n = (i + (e.key === "ArrowDown" ? 1 : tabs.length - 1)) % tabs.length;
      tabs[n].focus();
      setAt(n);
    } else if (i >= 0 && e.key === "ArrowRight") {
      e.preventDefault();
      panel.current!.querySelector<HTMLElement>(".menu-pages.on a")?.focus();
    } else if (i < 0 && e.key === "ArrowLeft") {
      e.preventDefault();
      tabs[at]?.focus();
    }
  };

  return (
    <>
      <button
        ref={btn}
        type="button"
        aria-expanded={open}
        aria-controls="all-pages"
        aria-label="All pages"
        onClick={() => {
          last.current = null;
          setOpen(!open);
        }}
        className="bar-btn"
      >
        <svg viewBox="0 0 24 24" className="bar-icon sm:hidden" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
        <span className="max-sm:hidden">All pages</span>
      </button>
      {open && (
        <div ref={panel} id="all-pages" className="menu-panel" onPointerMove={hover} onKeyDown={keys}>
          {groups.map((g, i) => (
            <div key={g.title} className="menu-group">
              <button type="button" data-section={i} aria-expanded={i === at} aria-controls={`pages-${i}`} onClick={() => setAt(i === at && window.matchMedia("(max-width: 639px)").matches ? -1 : i)} className="menu-section">
                {g.title}
                <span className="num text-fog">{g.links.length}</span>
              </button>
              <div id={`pages-${i}`} hidden={i !== at} className={`menu-pages ${i === at ? "on" : ""}`}>
                <Link href={g.href} className="menu-all">{g.href.startsWith("/explore") ? "See every page with descriptions" : `Open ${g.title}`}</Link>
                <ul>
                  {g.links.map(([label, href]) => (
                    <li key={href}>
                      <Link href={href} aria-current={path === href ? "page" : undefined}>{label}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
