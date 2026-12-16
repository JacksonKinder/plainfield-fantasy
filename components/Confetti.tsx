"use client";

import { useEffect, useState } from "react";

export function Confetti() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setOn(true);
    const t = setTimeout(() => setOn(false), 4500);
    return () => clearTimeout(t);
  }, []);
  if (!on) return null;
  const colors = ["#f3b63a", "#54c585", "#e8644f", "#6fb7e8", "#ece8da"];
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-40 overflow-hidden">
      {Array.from({ length: 60 }, (_, i) => (
        <span
          key={i}
          className="confetti"
          style={{ left: `${(i * 37) % 100}%`, background: colors[i % colors.length], animationDelay: `${(i % 12) * 0.12}s`, animationDuration: `${2.4 + (i % 5) * 0.4}s` }}
        />
      ))}
    </div>
  );
}
