"use client";

import { useState } from "react";
import type { PairDna } from "@/lib/matchup";

type M = { id: string; name: string; color: string };

export function MatchupExplorer({ managers, pairs, groups, start }: { managers: M[]; pairs: PairDna[]; groups: readonly string[]; start: [string, string] }) {
  const [x, setX] = useState(start[0]);
  const [y, setY] = useState(start[1]);
  const byId = new Map(managers.map((m) => [m.id, m]));
  const [lo, hi] = x < y ? [x, y] : [y, x];
  const p = pairs.find((q) => q.a === lo && q.b === hi);
  const flip = x !== lo; // show the left picker's manager on the left
  const L = byId.get(x)!;
  const R = byId.get(y)!;
  const side = (v: { a: number; b: number }) => (flip ? { l: v.b, r: v.a } : { l: v.a, r: v.b });
  const select = (value: string, set: (v: string) => void, other: string, label: string) => (
    <label>
      <span className="mb-1 block text-sm text-fog">{label}</span>
      <select value={value} onChange={(e) => set(e.target.value)} className="max-w-full rounded-md border border-chalk/20 bg-pitch px-3 py-2">
        {managers
          .filter((m) => m.id !== other)
          .map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
      </select>
    </label>
  );
  return (
    <div className="mt-4">
      <div className="flex flex-wrap items-end gap-4">
        {select(x, setX, y, "Manager")}
        <span className="pb-2 text-fog">vs</span>
        {select(y, setY, x, "Opponent")}
      </div>
      {!p ? (
        <p className="mt-6 text-fog">These two have never met in a league game.</p>
      ) : (
        <div className="mt-6">
          <p aria-live="polite" className="text-lg">
            <span className="font-semibold" style={{ color: L.color }}>
              {L.name}
            </span>{" "}
            <span className="num">{flip ? p.bWins : p.aWins}</span>, <span className="font-semibold" style={{ color: R.color }}>{R.name}</span>{" "}
            <span className="num">{flip ? p.aWins : p.bWins}</span> <span className="text-fog">in {p.meetings} meetings</span>
          </p>
          <ul className="mt-4 space-y-3">
            {groups.map((g) => {
              const avg = p.avg[g as keyof PairDna["avg"]];
              if (!avg) return null;
              const a = side(avg);
              const won = side(p.won[g as keyof PairDna["won"]]);
              const total = a.l + a.r || 1;
              const decided = p.decided[g as keyof PairDna["decided"]];
              return (
                <li key={g} className="rounded-md border border-chalk/10 bg-pitch/60 px-4 py-3">
                  <div className="flex items-baseline justify-between text-sm">
                    <span className="num">
                      {a.l.toFixed(1)} <span className="text-fog">({won.l} won)</span>
                    </span>
                    <span className="display text-lg text-bulb">{g}</span>
                    <span className="num">
                      <span className="text-fog">({won.r} won)</span> {a.r.toFixed(1)}
                    </span>
                  </div>
                  <div className="mt-2 flex h-3 overflow-hidden rounded-full bg-turf" role="img" aria-label={`${g}: ${L.name} ${a.l.toFixed(1)} a game, ${R.name} ${a.r.toFixed(1)}`}>
                    <span style={{ width: `${(a.l / total) * 100}%`, background: L.color }} />
                    <span style={{ width: `${(a.r / total) * 100}%`, background: R.color }} />
                  </div>
                  {decided > 0 && (
                    <p className="mt-1 text-xs text-fog">
                      Biggest swing toward the winner in {decided} of {p.meetings} meetings.
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
