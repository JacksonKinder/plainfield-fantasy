"use client";

import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef } from "react";

// Site-wide effects (the motion ones are skipped under "reduce motion"):
// 1. Cards below the fold rise in one after another as they scroll into view (siblings are staggered).
// 2. A soft floodlight follows the mouse (fine pointers only), brightening whatever it passes over.
// 3. Orange buttons lean toward the cursor. 4. A quick orange wipe plays on page changes.
// 5. The backdrop follows the visitor's local time (day, dusk, night) and drifts snow in December and January.
// Rows and cards arrive one after another the first time a page is opened; coming back to it shows them at once.
const opened = new Set<string>();

export function Motion() {
  const path = usePathname();
  const light = useRef<HTMLDivElement>(null);
  const snap = useRef<HTMLDivElement>(null);
  const first = useRef(true);

  useLayoutEffect(() => {
    document.documentElement.toggleAttribute("data-seen", opened.has(path));
    opened.add(path);
  }, [path]);

  useEffect(() => {
    const d = new Date();
    const h = d.getHours();
    const root = document.documentElement;
    root.dataset.sky = h >= 6 && h < 17 ? "day" : h >= 17 && h < 20 ? "dusk" : "night";
    if (d.getMonth() === 11 || d.getMonth() === 0) root.dataset.snow = "1";
  }, []);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const el = snap.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    el.classList.remove("go");
    void el.offsetWidth;
    el.classList.add("go");
  }, [path]);

  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let cur: HTMLElement | null = null;
    const reset = (el: HTMLElement | null) => {
      el?.style.removeProperty("--tx");
      el?.style.removeProperty("--ty");
    };
    const lean = (e: PointerEvent) => {
      const t = (e.target as Element).closest?.("button.bg-bulb, a.bg-bulb") as HTMLElement | null;
      if (cur && cur !== t) reset(cur);
      cur = t;
      if (!t) return;
      const r = t.getBoundingClientRect();
      t.style.setProperty("--tx", `${(e.clientX - (r.left + r.width / 2)) * 0.18}px`);
      t.style.setProperty("--ty", `${(e.clientY - (r.top + r.height / 2)) * 0.3}px`);
    };
    window.addEventListener("pointermove", lean, { passive: true });
    return () => window.removeEventListener("pointermove", lean);
  }, []);

  useEffect(() => {
    // Wait a moment so the page has finished hydrating before we touch its markup (changing it earlier causes hydration warnings).
    const setup = () => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const cards = document.documentElement.hasAttribute("data-seen") ? [] : [...document.querySelectorAll<HTMLElement>("main .bg-pitch")].filter(
      (el) => !el.parentElement?.closest(".bg-pitch") && el.getBoundingClientRect().top > window.innerHeight * 0.95,
    );
    const timers: number[] = [];
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          const el = e.target as HTMLElement;
          io.unobserve(el);
          el.classList.add("rv-in");
          // Drop the helper classes afterwards so normal hover transitions come back.
          timers.push(window.setTimeout(() => el.classList.remove("rv", "rv-in"), 1000 + Number(el.style.getPropertyValue("--i") || 0) * 70));
        }
      },
      { rootMargin: "0px 0px -6% 0px" },
    );
    const seen = new Map<Element | null, number>();
    for (const el of cards) {
      const n = seen.get(el.parentElement) ?? 0;
      seen.set(el.parentElement, n + 1);
      el.style.setProperty("--i", String(Math.min(n, 5)));
      el.classList.add("rv");
      io.observe(el);
    }
    // Charts that draw themselves wait (paused) until they scroll into view.
    const charts = [...document.querySelectorAll<HTMLElement>("main svg.chart, main .drive-row, main .bracket-lines")].filter((el) => el.getBoundingClientRect().top > window.innerHeight * 0.95);
    const cio = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { e.target.classList.remove("draw-wait"); cio.unobserve(e.target); }
    });
    for (const el of charts) { el.classList.add("draw-wait"); cio.observe(el); }
    return () => {
      io.disconnect();
      cio.disconnect();
      timers.forEach(clearTimeout);
      for (const el of cards) el.classList.remove("rv", "rv-in");
      for (const el of charts) el.classList.remove("draw-wait");
    };
    };
    let undo: void | (() => void);
    const t = window.setTimeout(() => {
      undo = setup();
    }, 350);
    return () => {
      clearTimeout(t);
      if (typeof undo === "function") undo();
    };
  }, [path]);

  useEffect(() => {
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const el = light.current;
    if (!fine || calm || !el) return;
    let raf = 0;
    const move = (e: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        el.style.setProperty("--mx", `${e.clientX}px`);
        el.style.setProperty("--my", `${e.clientY}px`);
        el.style.opacity = "1";
      });
    };
    const leave = () => (el.style.opacity = "0");
    window.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    return () => {
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", leave);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <>
      <div ref={light} className="floodlight" aria-hidden="true" />
      <div ref={snap} className="snap-wipe" aria-hidden="true" />
    </>
  );
}
