"use client";

import { useRef, useState } from "react";

type S = { label: string; color: string; values: (number | null)[] };

// Drag a finger or the mouse across a chart: a vertical line follows it and a card shows every team's value at that point.
// The chart itself is drawn on the server; this only adds the overlay. The same numbers are in the "Show data" table for screen readers.
export function Scrubber({ W, padL, padR, labels, series, children }: { W: number; padL: number; padR: number; labels: string[]; series: S[]; children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [i, setI] = useState<number | null>(null);
  const n = labels.length;

  const at = (clientX: number) => {
    const r = box.current!.getBoundingClientRect();
    const vx = ((clientX - r.left) / r.width) * W;
    const idx = Math.round(((vx - padL) / (W - padL - padR)) * (n - 1));
    setI(Math.max(0, Math.min(n - 1, idx)));
  };

  const pct = i == null ? 0 : ((padL + (i * (W - padL - padR)) / Math.max(1, n - 1)) / W) * 100;
  const rows = i == null ? [] : series.flatMap((s) => (s.values[i] == null ? [] : [{ ...s, v: s.values[i] as number }])).sort((a, b) => b.v - a.v);

  return (
    <div
      ref={box}
      className="relative"
      style={{ touchAction: "pan-y" }}
      onPointerMove={(e) => at(e.clientX)}
      onPointerDown={(e) => at(e.clientX)}
      onPointerLeave={() => setI(null)}
      onPointerCancel={() => setI(null)}
    >
      {children}
      {i != null && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 w-full">
          <div className="absolute inset-y-3 w-px bg-chalk/60 transition-[left] duration-75 motion-reduce:transition-none" style={{ left: `${pct}%` }} />
          <div
            className="absolute top-2 z-10 min-w-[9rem] rounded-md border border-chalk/20 bg-pitch overlay-solid px-3 py-2 text-xs shadow-xl transition-[left] duration-75 motion-reduce:transition-none"
            style={{ left: `${pct}%`, transform: pct > 55 ? "translateX(calc(-100% - 12px))" : "translateX(12px)" }}
          >
            <p className="mb-1 font-semibold text-bulb">{labels[i]}</p>
            <ul className="space-y-0.5">
              {rows.map((r) => (
                <li key={r.label} className="flex items-center justify-between gap-3">
                  <span className="flex min-w-0 items-center gap-1.5">
                    <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: r.color }} />
                    <span className="truncate">{r.label}</span>
                  </span>
                  <span className="num font-semibold">{r.v.toFixed(1)}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
