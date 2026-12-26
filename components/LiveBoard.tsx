"use client";

import { useEffect, useRef, useState } from "react";
import { PullToRefresh } from "@/components/PullToRefresh";
import { FlashScore } from "@/components/FlashScore";
import { SoundToggle } from "@/components/SoundToggle";
import { TugBar } from "@/components/TugBar";
import { TdTakeover } from "@/components/TdTakeover";
import { Freshness } from "@/components/Freshness";

// A score this big gets the full-screen touchdown banner (once per team per week per browser session).
const TD_POINTS = 150;

type Team = { team: string; owner: string };
type Match = { roster_id: number; matchup_id: number | null; points: number };
type BracketGame = { week: number; a: number; b: number; label: string };

const API = "https://api.sleeper.app/v1";

export function LiveBoard({ leagueId, teams, bracket }: { leagueId: string; teams: Record<number, Team>; bracket: BracketGame[] }) {
  const [week, setWeek] = useState<number | null>(null);
  const [rows, setRows] = useState<Match[]>([]);
  const [updated, setUpdated] = useState<Date | null>(null);
  const [failed, setFailed] = useState(false);
  const [td, setTd] = useState<{ team: string; points: number } | null>(null);
  const reload = useRef<() => Promise<void>>(async () => {});

  useEffect(() => {
    let stop = false;
    let retries = 0;
    async function load() {
      try {
        const state = await (await fetch(`${API}/state/nfl`)).json();
        const wk: number = state.week;
        const ms: Match[] = await (await fetch(`${API}/league/${leagueId}/matchups/${wk}`)).json();
        if (stop) return;
        setWeek(wk);
        setRows(ms);
        setUpdated(new Date());
        setFailed(false);
        retries = 0;
      } catch {
        if (!stop) {
          setFailed(true);
          if (retries++ < 3) setTimeout(() => !stop && load(), 8000 * retries); // try again soon: 8s, 16s, 24s
        }
      }
    }
    reload.current = load;
    load();
    const id = setInterval(() => {
      if (document.visibilityState === "visible") load();
    }, 60000);
    return () => {
      stop = true;
      clearInterval(id);
    };
  }, [leagueId]);

  useEffect(() => {
    if (week == null) return;
    for (const r of rows) {
      if (r.points < TD_POINTS) continue;
      const key = `pf-td-${week}-${r.roster_id}`;
      if (sessionStorage.getItem(key)) continue;
      sessionStorage.setItem(key, "1");
      setTd({ team: teams[r.roster_id]?.team ?? "A team", points: r.points });
      break;
    }
  }, [rows, week, teams]);

  if (failed && !rows.length)
    return (
      <div role="alert" className="mt-6 flex flex-wrap items-center gap-4 rounded-md border border-loss/40 bg-pitch p-4">
        <p>Live scores could not be loaded. Sleeper may be busy.</p>
        <button type="button" className="btn" onClick={() => reload.current()}>Try again</button>
      </div>
    );
  if (!rows.length)
    return (
      <div role="status" className="mt-6 divide-y divide-chalk/10 rounded-lg border border-chalk/10 bg-pitch">
        <span className="sr-only">Loading live scores</span>
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex h-36 items-center justify-between gap-6 px-6">
            <span className="h-5 w-32 rounded bg-chalk/10" />
            <span className="h-12 w-48 rounded bg-chalk/10" />
            <span className="h-5 w-32 rounded bg-chalk/10" />
          </div>
        ))}
      </div>
    );

  // In playoff weeks the bracket decides who plays whom, so build games from it. Otherwise use Sleeper's matchup pairs.
  const pts = new Map(rows.map((r) => [r.roster_id, r.points]));
  const weekBracket = bracket.filter((g) => g.week === week);
  let shown: { x: { roster_id: number; matchup_id: number | null; points: number }; y: { roster_id: number; matchup_id: number | null; points: number }; label: string | null }[];
  if (weekBracket.length) {
    shown = weekBracket.map((g) => ({
      x: { roster_id: g.a, matchup_id: g.a * 1000 + g.b, points: pts.get(g.a) ?? 0 },
      y: { roster_id: g.b, matchup_id: g.a * 1000 + g.b, points: pts.get(g.b) ?? 0 },
      label: g.label,
    }));
  } else {
    const groups = new Map<number, Match[]>();
    for (const r of rows) if (r.matchup_id != null) groups.set(r.matchup_id, [...(groups.get(r.matchup_id) ?? []), r]);
    shown = [...groups.values()].filter((g) => g.length === 2).map(([x, y]) => ({ x, y, label: null }));
  }
  const started = rows.some((r) => r.points > 0);

  return (
    <PullToRefresh onRefresh={() => reload.current()}>
      {td && <TdTakeover team={td.team} points={td.points} onDone={() => setTd(null)} />}
      <p className="mt-2 text-fog">
        Week {week} · {started ? "scores are live" : "games have not started yet"}{updated && <> · <Freshness at={updated.toISOString()} label="updated" staleMin={3} /></>}
        {failed && " · last refresh failed, showing the previous numbers"}
      </p>
      <p className="mt-1 text-sm text-fog">Provisional: the NFL can adjust stats through Tuesday.</p>
      <p className="mt-3"><SoundToggle /></p>
      <ul className="mt-6 overflow-hidden rounded-lg border border-bulb/40 bg-pitch">
        {shown.map(({ x, y, label }) => {
          const lead = x.points === y.points ? 0 : x.points > y.points ? 1 : -1;
          return (
            <li key={x.matchup_id} className="grid grid-cols-2 items-center gap-x-4 gap-y-2 border-b border-chalk/10 px-4 py-4 last:border-0 sm:grid-cols-[1fr_auto_1fr] sm:gap-8 sm:px-6">
              <div className="min-w-0">
                <p className={`truncate text-lg font-semibold ${started && lead < 0 ? "opacity-60" : ""}`}>{teams[x.roster_id]?.team}</p>
                <p className="text-sm text-fog">{teams[x.roster_id]?.owner}</p>
              </div>
              <div className="display num order-first col-span-2 flex items-baseline justify-center gap-3 text-5xl text-bulb sm:order-none sm:col-span-1 sm:text-6xl">
                <span className={lead < 0 ? "opacity-50" : ""}><FlashScore value={x.points} /></span>
                <span className="text-base text-fog sm:text-xl">to</span>
                <span className={lead > 0 ? "opacity-50" : ""}><FlashScore value={y.points} /></span>
              </div>
              <div className="min-w-0 text-right">
                <p className={`truncate text-lg font-semibold ${started && lead > 0 ? "opacity-60" : ""}`}>{teams[y.roster_id]?.team}</p>
                <p className="text-sm text-fog">{teams[y.roster_id]?.owner}</p>
              </div>
              <TugBar a={x.points} b={y.points} />
              {label && <p className="col-span-2 text-center text-sm text-bulb sm:col-span-3">{label}</p>}
            </li>
          );
        })}
      </ul>
    </PullToRefresh>
  );
}
