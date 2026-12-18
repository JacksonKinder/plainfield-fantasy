"use client";

import { useLayoutEffect, useRef, useState } from "react";

type Row = { ownerId: string; teamName: string; w: number; l: number; t: number; pf: number; rank: number };
type Snap = { week: number; rows: Row[] };
type Name = { name: string; color: string };

export function TimeMachine({ snaps, names, cutoff }: { snaps: Snap[]; names: Record<string, Name>; cutoff: number }) {
  const [i, setI] = useState(snaps.length - 1);
  const snap = snaps[i];
  const prev = i > 0 ? snaps[i - 1] : null;
  const body = useRef<HTMLTableSectionElement>(null);
  const tops = useRef<Map<string, number>>(new Map());
  // When the week changes, rows slide from where they were to where they are now.
  useLayoutEffect(() => {
    const rows = [...(body.current?.querySelectorAll<HTMLElement>("tr[data-id]") ?? [])];
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    for (const tr of rows) {
      const was = tops.current.get(tr.dataset.id!);
      const now = tr.getBoundingClientRect().top;
      if (!calm && was != null && was !== now) {
        tr.style.transition = "none";
        tr.style.transform = `translateY(${was - now}px)`;
        void tr.offsetHeight;
        tr.style.transition = "transform 520ms cubic-bezier(0.22, 1, 0.36, 1)";
        tr.style.transform = "";
      }
      tops.current.set(tr.dataset.id!, now);
    }
  }, [i]);
  return (
    <div>
      <label className="block text-sm text-fog" htmlFor="tm-week">
        Standings after week <span className="num font-semibold text-bulb">{snap.week}</span>
      </label>
      <input
        id="tm-week"
        type="range"
        min={0}
        max={snaps.length - 1}
        value={i}
        onChange={(e) => setI(Number(e.target.value))}
        className="mt-2 w-full accent-[#ff8433]"
      />
      <div className="mt-1 flex justify-between text-xs text-fog">
        <span>Week {snaps[0].week}</span>
        <span>Week {snaps[snaps.length - 1].week}</span>
      </div>
      <div className="mt-4 overflow-x-auto rounded-md border border-chalk/10 bg-pitch/60">
        <table className="tbl">
          <thead>
            <tr>
              <th>#</th>
              <th>Team</th>
              <th className="r">Move</th>
              <th className="r">Record</th>
              <th className="r">Points for</th>
            </tr>
          </thead>
          <tbody ref={body}>
            {snap.rows.map((r) => {
              const was = prev?.rows.find((x) => x.ownerId === r.ownerId)?.rank;
              const move = was ? was - r.rank : 0;
              return (
                <tr key={r.ownerId} data-id={r.ownerId} className={r.rank === cutoff ? "[&>td]:border-b-2 [&>td]:border-b-bulb/60" : ""}>
                  <td className="num text-fog">{r.rank}</td>
                  <td>
                    <p className="font-semibold">{r.teamName}</p>
                    <p className="text-sm" style={{ color: names[r.ownerId]?.color }}>
                      {names[r.ownerId]?.name}
                    </p>
                  </td>
                  <td className={`r num ${move > 0 ? "text-win" : move < 0 ? "text-loss" : "text-fog"}`}>{move > 0 ? `▲ ${move}` : move < 0 ? `▼ ${-move}` : "–"}</td>
                  <td className="r num">
                    {r.w}-{r.l}
                    {r.t ? `-${r.t}` : ""}
                  </td>
                  <td className="r num">{r.pf.toFixed(1)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
