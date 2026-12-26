"use client";

import { useEffect, useState, type ReactNode } from "react";
import { HelmetShape } from "@/components/Helmet";
import { Pills } from "./Glide";
import { useQueryState } from "./useQueryState";

export type FieldTeam = { id: string; name: string; team: string; color: string; w: number; l: number; t: number };

const LANE = 42;
const TOP = 30;
const YARDS = ["10", "20", "30", "40", "50", "40", "30", "20", "10"];

// Standings as a toggle: the usual table, or a field. On the field each team is a helmet; the further right it sits, the better its
// win percentage (own goal line on the left, opponent's end zone on the right). Helmets run onto the field when the view opens.
export function StandingsView({ teams, cutoff, children }: { teams: FieldTeam[]; cutoff: number; children: ReactNode }) {
  const [view, setView] = useQueryState<"table" | "field">("view", "table", ["table", "field"]);
  const [go, setGo] = useState(false);
  useEffect(() => {
    if (view !== "field") return;
    setGo(false);
    const t = setTimeout(() => setGo(true), 80);
    return () => clearTimeout(t);
  }, [view]);

  return (
    <div>
      <div className="mt-4">
        <Pills name="standings-view" label="Standings view" value={view} onChange={setView} options={[["table", "Table"], ["field", "Field view"]]} />
      </div>
      {view === "table" ? (
        <div className="mt-4">{children}</div>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <div className="grid min-w-[700px] grid-cols-[8.5rem_1fr]">
            <ul style={{ paddingTop: TOP }} aria-hidden="true">
              {teams.map((t, i) => (
                <li key={t.id} className="flex items-center justify-end truncate pr-3 text-sm font-semibold" style={{ height: LANE, color: t.color }}>
                  <span className="mr-2 text-fog num">{i + 1}</span>
                  <span className="truncate">{t.name}</span>
                </li>
              ))}
            </ul>
            <div className="field-board relative overflow-hidden rounded-lg" style={{ height: TOP + teams.length * LANE + 10 }}>
              <span className="endzone" style={{ left: 0, width: "6%" }} />
              <span className="endzone endzone-r" style={{ right: 0, width: "6%" }} />
              {YARDS.map((y, i) => (
                <span key={i} className="yard-num" style={{ left: `${6 + (i + 1) * 8.8}%` }}>{y}</span>
              ))}
              {Array.from({ length: 11 }, (_, i) => (
                <span key={i} className="yard-line" style={{ left: `${6 + i * 8.8}%`, opacity: i % 5 === 0 ? 0.55 : 0.25 }} />
              ))}
              {cutoff > 0 && cutoff < teams.length && (
                <span className="cutoff-line" style={{ top: TOP + cutoff * LANE }}>
                  <b>Playoff line</b>
                </span>
              )}
              <ol>
                {teams.map((t, i) => {
                  const g = t.w + t.l + t.t;
                  const p = g ? (t.w + t.t / 2) / g : 0.5;
                  const x = 6 + p * 88;
                  return (
                    <li key={t.id} className="helmet-run" style={{ top: TOP + i * LANE, height: LANE, left: `${go ? x : 6}%`, transitionDelay: `${i * 55}ms` }}>
                      <HelmetShape color={t.color} className="h-8 w-11 shrink-0" />
                      <span className="helmet-rec num">{t.w}-{t.l}{t.t ? `-${t.t}` : ""}</span>
                      <span className="sr-only">{t.name}, {t.team}</span>
                    </li>
                  );
                })}
              </ol>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
