"use client";

import { useEffect, useState } from "react";

type S = { ownerId: string; label: string; color: string; cum: number[] };

export function PointsRace({ weeks, series }: { weeks: number[]; series: S[] }) {
  const [i, setI] = useState(weeks.length - 1);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      setI((v) => {
        if (v >= weeks.length - 1) {
          setPlaying(false);
          return v;
        }
        return v + 1;
      });
    }, 750);
    return () => clearInterval(id);
  }, [playing, weeks.length]);
  const rows = series.map((s) => ({ ...s, v: s.cum[i] })).sort((a, b) => b.v - a.v);
  const max = Math.max(...series.map((s) => s.cum[weeks.length - 1]));
  const rank = new Map(rows.map((r, k) => [r.ownerId, k]));
  return (
    <div>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => {
            if (!playing && i >= weeks.length - 1) setI(0);
            setPlaying((p) => !p);
          }}
          className="rounded-full bg-bulb px-4 py-1.5 text-sm font-bold text-turf"
        >
          {playing ? "Pause" : "Play the season"}
        </button>
        <input aria-label="Week" type="range" min={0} max={weeks.length - 1} value={i} onChange={(e) => { setPlaying(false); setI(Number(e.target.value)); }} className="flex-1 accent-[#f3b63a]" />
        <span className="num w-20 text-right font-semibold text-bulb">Week {weeks[i]}</span>
      </div>
      <div className="relative mt-4" style={{ height: series.length * 38 }}>
        {series.map((s) => (
          <div
            key={s.ownerId}
            className="absolute left-0 right-0 flex items-center gap-3"
            style={{ transform: `translateY(${(rank.get(s.ownerId) ?? 0) * 38}px)`, transition: "transform 600ms ease", height: 34 }}
          >
            <span className="w-28 shrink-0 truncate text-sm">{s.label}</span>
            <div className="h-6 flex-1 rounded bg-chalk/5">
              <div className="h-6 rounded" style={{ width: `${(s.cum[i] / max) * 100}%`, background: s.color, transition: "width 600ms ease" }} />
            </div>
            <span className="num w-16 text-right text-sm font-semibold">{s.cum[i].toFixed(0)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
