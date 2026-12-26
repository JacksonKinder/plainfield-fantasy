"use client";

import { useMemo, useState } from "react";
import type { BigPlay } from "@/lib/bigplays";
import { ReplayPlayer, lastName } from "./ReplayPlayer";

export function BigPlayReplays({ plays, seasons, total, focusId, notice }: { plays: BigPlay[]; seasons: number[]; total: number; focusId?: string | null; notice?: string | null }) {
  const [season, setSeason] = useState<number | "all">("all");
  const [tdOnly, setTdOnly] = useState(false);
  const [mineOnly, setMineOnly] = useState(false);
  const list = useMemo(
    () =>
      plays
        .filter((p) => p.id === focusId || ((season === "all" || p.season === season) && (!tdOnly || p.td) && (!mineOnly || p.targetStake?.started)))
        .sort((a, b) => b.yards - a.yards || b.season - a.season || b.week - a.week),
    [plays, season, tdOnly, mineOnly, focusId],
  );
  const [pickedId, setPickedId] = useState<string | null>(focusId ?? null);
  const play = list.find((p) => p.id === pickedId) ?? list[0] ?? null;

  const chip = (on: boolean) => `rounded-full border px-4 py-1.5 text-sm font-semibold ${on ? "border-chalk bg-chalk text-turf" : "border-chalk/20 text-fog hover:text-chalk"}`;

  if (!play) {
    return (
      <div className="mt-6 rounded-lg border border-chalk/10 bg-pitch p-6">
        {notice ? <p className="mb-3 text-bulb">{notice}</p> : null}
        <p>No plays match. Try another season or turn a filter off.</p>
        <button type="button" onClick={() => { setSeason("all"); setTdOnly(false); setMineOnly(false); }} className="mt-3 rounded-full bg-bulb px-5 py-2 font-semibold text-turf">Show all plays</button>
      </div>
    );
  }

  return (
    <>
      {notice ? <p role="status" className="mt-6 rounded-md border border-bulb/50 bg-pitch p-4 text-bulb">{notice}</p> : null}
      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <ReplayPlayer play={play} />

        <section aria-label="Choose a play">
          <div className="rounded-xl border border-chalk/10 bg-pitch p-4">
            <div className="flex flex-wrap gap-2" role="group" aria-label="Season">
              <button type="button" aria-pressed={season === "all"} onClick={() => setSeason("all")} className={chip(season === "all")}>All</button>
              {seasons.map((s) => (
                <button key={s} type="button" aria-pressed={season === s} onClick={() => setSeason(s)} className={chip(season === s)}>
                  {s}
                </button>
              ))}
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" aria-pressed={tdOnly} onClick={() => setTdOnly((v) => !v)} className={chip(tdOnly)}>Touchdowns</button>
              <button type="button" aria-pressed={mineOnly} onClick={() => setMineOnly((v) => !v)} className={chip(mineOnly)}>Started in our league</button>
            </div>
            <p className="mt-3 text-sm text-fog">
              {list.length} plays shown, picked from {total.toLocaleString("en-US")} passes and runs of {40}+ yards (or long touchdowns) since {Math.min(...seasons)}.
            </p>
            <ul className="mt-3 max-h-[34rem] space-y-2 overflow-y-auto pr-1">
              {list.map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    aria-pressed={p.id === play.id}
                    onClick={() => setPickedId(p.id)}
                    className={`flex w-full items-center gap-3 rounded-lg border px-3 py-2 text-left ${p.id === play.id ? "border-bulb bg-bulb/15" : "border-chalk/10 bg-pitch/60 hover:border-bulb/60"}`}
                  >
                    <span className="display num w-16 shrink-0 text-3xl text-bulb">{p.yards}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">
                        {lastName(p.target.name)} {p.td ? <span className="ml-1 rounded bg-bulb px-1.5 py-0.5 text-xs text-turf">TD</span> : null}
                      </span>
                      <span className="block truncate text-xs text-fog">
                        {p.type === "pass" ? `${lastName(p.qb?.name ?? null)} pass` : "Run"} · {p.off} vs {p.def} · {p.season} {p.post ? "playoffs" : `wk ${p.week}`}
                      </span>
                    </span>
                    {p.targetStake?.started ? <span className="shrink-0 rounded-full border border-win/60 px-2 py-0.5 text-xs text-win">ours</span> : null}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>
    </>
  );
}
