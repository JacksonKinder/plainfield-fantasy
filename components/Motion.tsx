"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

// Two site-wide effects, both skipped under "reduce motion":
// 1. Cards below the fold rise in one after another as they scroll into view (siblings are staggered).
// 2. A soft floodlight follows the mouse (fine pointers only), brightening whatever it passes over.
export function Motion() {
  const path = usePathname();
  const light = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const cards = [...document.querySelectorAll<HTMLElement>("main .bg-pitch")].filter(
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

  return <div ref={light} className="floodlight" aria-hidden="true" />;
}
