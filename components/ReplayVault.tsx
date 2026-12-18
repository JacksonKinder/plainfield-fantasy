"use client";

import { useMemo, useState } from "react";
import type { VaultEntry } from "@/lib/bigplays";
import { verdictText } from "@/lib/consequence";
import { ReplayPlayer, lastName } from "./ReplayPlayer";

const line = (e: VaultEntry) => {
  const name = e.who === "target" ? e.target.name : e.qb?.name ?? null;
  return verdictText(e.verdict, { team: e.stake.teamName, opp: e.stake.oppTeamName, player: lastName(name), pts: e.who === "target" ? e.pts.target : e.pts.qb ?? 0 });
};

export function ReplayVault({ entries, checked }: { entries: VaultEntry[]; checked: number }) {
  const [kind, setKind] = useState<"all" | "decided" | "bench">("all");
  const list = useMemo(() => entries.filter((e) => kind === "all" || e.verdict.kind === kind), [entries, kind]);
  const [pickedId, setPickedId] = useState<string | null>(null);
  const picked = list.find((e) => e.id === pickedId) ?? list[0] ?? null;
  const chip = (on: boolean) => `rounded-full border px-4 py-1.5 text-sm font-semibold ${on ? "border-bulb bg-bulb text-turf" : "border-chalk/20 text-fog hover:text-chalk"}`;
  const counts = { decided: entries.filter((e) => e.verdict.kind === "decided").length, bench: entries.filter((e) => e.verdict.kind === "bench").length };

  if (!picked) return <p className="mt-6 rounded-md border border-chalk/10 bg-pitch p-4">No play in the data decided a league matchup yet.</p>;

  return (
    <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
      <ReplayPlayer
        play={picked}
        extra={
          <p className={`mt-3 rounded-md border px-3 py-2 ${picked.verdict.kind === "decided" ? "border-win/50" : "border-loss/50"}`}>
            <strong className={picked.verdict.kind === "decided" ? "text-win" : "text-loss"}>{picked.verdict.kind === "decided" ? "This play won the matchup." : "This play was left on the bench."}</strong>{" "}
            {line(picked)} Final: {picked.stake.myScore?.toFixed(2)} to {picked.stake.oppScore?.toFixed(2)}.
          </p>
        }
      />
      <section aria-label="Choose a play">
        <div className="rounded-xl border border-chalk/10 bg-pitch p-4">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Kind">
            <button type="button" aria-pressed={kind === "all"} onClick={() => setKind("all")} className={chip(kind === "all")}>All ({entries.length})</button>
            <button type="button" aria-pressed={kind === "decided"} onClick={() => setKind("decided")} className={chip(kind === "decided")}>Won it ({counts.decided})</button>
            <button type="button" aria-pressed={kind === "bench"} onClick={() => setKind("bench")} className={chip(kind === "bench")}>Left on the bench ({counts.bench})</button>
          </div>
          <p className="mt-3 text-sm text-fog">Closest matchups first. Checked {checked.toLocaleString("en-US")} big-play stakes across every league season.</p>
          <ul className="mt-3 max-h-[34rem] space-y-2 overflow-y-auto pr-1">
            {list.map((e) => (
              <li key={e.id}>
                <button
                  type="button"
                  aria-pressed={e.id === picked.id}
                  onClick={() => setPickedId(e.id)}
                  className={`w-full rounded-lg border px-3 py-2 text-left ${e.id === picked.id ? "border-bulb bg-bulb/15" : "border-chalk/10 bg-pitch/60 hover:border-bulb/60"}`}
                >
                  <span className="flex items-center gap-2">
                    <span className="display num text-2xl text-bulb">{e.yards}</span>
                    <span className="min-w-0 flex-1 truncate font-semibold">{lastName(e.who === "target" ? e.target.name : e.qb?.name ?? null)}{e.td ? " TD" : ""}</span>
                    <span className={`shrink-0 rounded-full border px-2 py-0.5 text-xs ${e.verdict.kind === "decided" ? "border-win/60 text-win" : "border-loss/60 text-loss"}`}>{e.verdict.kind === "decided" ? "won it" : "bench"}</span>
                  </span>
                  <span className="block truncate text-xs text-fog">
                    {e.stake.teamName} vs {e.stake.oppTeamName ?? "?"} · by {e.verdict.margin} · {e.season} wk {e.week}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
