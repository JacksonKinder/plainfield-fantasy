"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

type Link = { from: number; to: number; slot: 0 | 1; lit: boolean };
type P = { d: string; lit: boolean; key: string };

// Wraps the bracket cards and draws elbow connectors from each game to the game it feeds. It measures the cards (marked with
// data-game / data-slot), so it only draws when the rounds sit side by side (wide screens). A path is "lit" (orange) when a
// winner has already moved along it; losers' paths into the third-place game are dim.
export function BracketFrame({ links, children }: { links: Link[]; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [paths, setPaths] = useState<P[]>([]);
  const [size, setSize] = useState({ w: 0, h: 0 });

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const draw = () => {
      const base = el.getBoundingClientRect();
      const wide = window.matchMedia("(min-width: 768px)").matches;
      const out: P[] = [];
      if (wide) {
        for (const l of links) {
          const a = el.querySelector<HTMLElement>(`[data-game="${l.from}"]`);
          const b = el.querySelector<HTMLElement>(`[data-slot="${l.to}-${l.slot}"]`);
          if (!a || !b) continue;
          const ra = a.getBoundingClientRect();
          const rb = b.getBoundingClientRect();
          if (rb.left <= ra.right) continue; // same column: nothing to connect
          const x1 = ra.right - base.left;
          const y1 = ra.top + ra.height / 2 - base.top;
          const x2 = rb.left - base.left;
          const y2 = rb.top + rb.height / 2 - base.top;
          const mid = x1 + (x2 - x1) / 2;
          out.push({ d: `M${x1} ${y1} H${mid} V${y2} H${x2}`, lit: l.lit, key: `${l.from}-${l.to}-${l.slot}` });
        }
      }
      setPaths(out);
      setSize({ w: base.width, h: base.height });
    };
    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(el);
    return () => ro.disconnect();
  }, [links]);

  return (
    <div ref={box} className="relative">
      {children}
      <svg className="bracket-lines" width={size.w} height={size.h} viewBox={`0 0 ${size.w || 1} ${size.h || 1}`} aria-hidden="true">
        {paths.map((p, i) => (
          <path key={p.key} d={p.d} pathLength={1} className={p.lit ? "lit" : ""} style={{ "--n": i } as React.CSSProperties} />
        ))}
      </svg>
    </div>
  );
}
