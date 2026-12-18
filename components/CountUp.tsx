"use client";

import { useEffect, useRef } from "react";

// Shows the final number in the server HTML, then counts up from zero once it scrolls into view. Skipped under "reduce motion".
export function CountUp({ value, decimals = 0, ms = 900 }: { value: number; decimals?: number; ms?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const text = value.toFixed(decimals);
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const run = () => {
      const t0 = performance.now();
      const tick = (now: number) => {
        const p = Math.min(1, (now - t0) / ms);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = (value * eased).toFixed(decimals);
        if (p < 1) raf = requestAnimationFrame(tick);
        else el.textContent = text;
      };
      raf = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting) {
        io.disconnect();
        run();
      }
    });
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      el.textContent = text;
    };
  }, [value, decimals, ms, text]);
  return (
    <span ref={ref} className="num">
      {text}
    </span>
  );
}
