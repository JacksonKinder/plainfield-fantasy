"use client";

import { useMemo, useState } from "react";
import { bestFill, fits, median, slotLabel, type LabYear, type Pl } from "./LabCore";

const f1 = (n: number) => n.toFixed(1);
const sel = "min-h-11 w-full rounded-md border border-chalk/30 bg-pitch px-3 py-2 text-base text-chalk";

function usePick(d: LabYear) {
  const [team, setTeam] = useState(d.initial.team);
  const [week, setWeek] = useState(d.initial.week);
  const weeks = Object.keys(d.weeks).map(Number);
  const tw = d.weeks[String(week)]?.[team] ?? null;
  const pool: Pl[] = useMemo(() => (tw ? tw.p.map(([pid, pts]) => ({ pid, pos: d.pl[pid]?.[1] ?? "?", pts })) : []), [tw, d.pl]);
  const picker = (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <label className="block text-sm text-fog">
        Team
        <select className={sel} value={team} onChange={(e) => setTeam(Number(e.target.value))}>
          {d.teams.map((t, i) => (
            <option key={t.id} value={i}>
              {t.name} ({t.team})
            </option>
          ))}
        </select>
      </label>
      <label className="block text-sm text-fog">
        Week
        <select className={sel} value={week} onChange={(e) => setWeek(Number(e.target.value))}>
          {weeks.map((w) => (
            <option key={w} value={w}>
              Week {w}
              {w >= d.playoffStart ? " (playoffs)" : ""}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
  return { team, week, tw, pool, picker };
}

function Verdict({ d, team, week, score, actual, tw }: { d: LabYear; team: number; week: number; score: number; actual: number; tw: NonNullable<ReturnType<typeof usePick>["tw"]> }) {
  const opp = tw.o >= 0 ? d.weeks[String(week)][tw.o] : null;
  const scores = d.weeks[String(week)].map((x, i) => (i === team ? score : (x?.t ?? 0)));
  const med = median(scores);
  const realMed = median(d.weeks[String(week)].map((x) => x?.t ?? 0));
  const result = (mine: number, theirs: number) => (mine > theirs ? "Win" : mine < theirs ? "Loss" : "Tie");
  const rows: { label: string; before: string; after: string; line: string }[] = [];
  if (opp) rows.push({ label: `vs ${d.teams[tw.o].name} (${f1(opp.t)})`, before: result(actual, opp.t), after: result(score, opp.t), line: `${f1(score - opp.t)}` });
  if (d.hasMedian && week < d.playoffStart) rows.push({ label: `vs the median (${f1(med)})`, before: result(actual, realMed), after: result(score, med), line: `${f1(score - med)}` });
  if (!rows.length) return <p className="mt-3 text-fog">No opponent this week (a bye).</p>;
  return (
    <ul className="mt-3 space-y-2">
      {rows.map((r) => (
        <li key={r.label} className="rounded-md border border-chalk/10 bg-pitch/60 px-3 py-2">
          <p className="text-fog">{r.label}</p>
          <p className="num">
            {r.before} <span className="text-fog">then</span>{" "}
            <span className={`font-bold ${r.after === "Win" ? "text-win" : r.after === "Loss" ? "text-loss" : ""}`}>{r.after}</span>{" "}
            <span className="text-fog">(margin {Number(r.line) > 0 ? "+" : ""}{r.line})</span>
            {r.before !== r.after && <span className="ml-2 rounded-full bg-bulb px-2 py-0.5 text-xs font-bold text-turf">Flipped</span>}
          </p>
        </li>
      ))}
    </ul>
  );
}

/** Bench regret replay: actual lineup against the best possible lineup, slot by slot. */
export function LabReplay({ data: d }: { data: LabYear }) {
  const { team, week, tw, pool, picker } = usePick(d);
  const best = useMemo(() => bestFill(d.slots, pool), [d.slots, pool]);
  const byId = new Map(pool.map((p) => [p.pid, p]));
  const name = (pid: string) => d.pl[pid]?.[0] ?? pid;
  const bestTotal = best.reduce((a, x) => a + (x?.pts ?? 0), 0);
  const startedTotal = tw ? tw.s.reduce((a, pid) => a + (byId.get(pid)?.pts ?? 0), 0) : 0;
  return (
    <div>
      {picker}
      {!tw ? (
        <p className="mt-4 text-fog">That team has no scored lineup for this week.</p>
      ) : (
        <>
          <p className="num mt-4 text-lg" aria-live="polite">
            Started <span className="font-bold">{f1(startedTotal)}</span>, best possible <span className="font-bold text-bulb">{f1(bestTotal)}</span>, left on bench{" "}
            <span className="font-bold text-loss">{f1(Math.max(0, bestTotal - startedTotal))}</span>
          </p>
          <div className="mt-3 overflow-x-auto rounded-md border border-chalk/10 bg-pitch/60">
            <table className="tbl">
              <thead>
                <tr>
                  <th>Slot</th>
                  <th>Started</th>
                  <th>Best lineup</th>
                </tr>
              </thead>
              <tbody>
                {d.slots.map((s, i) => {
                  const a = tw.s[i];
                  const b = best[i];
                  const changed = (a || "") !== (b?.pid ?? "");
                  return (
                    <tr key={i} className={changed ? "bg-bulb/10" : ""}>
                      <td className="font-semibold">{slotLabel(s)}</td>
                      <td>{a ? `${name(a)} ` : "Empty "}<span className="num text-fog">{a ? f1(byId.get(a)?.pts ?? 0) : ""}</span></td>
                      <td className={changed ? "font-semibold text-bulb" : ""}>{b ? `${name(b.pid)} ` : "Empty "}<span className="num">{b ? f1(b.pts) : ""}</span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-sm text-fog">Highlighted rows are where the best lineup differs from what was started.</p>
          <Verdict d={d} team={team} week={week} score={tw.t + bestTotal - startedTotal} actual={tw.t} tw={tw} />
        </>
      )}
    </div>
  );
}

/** Lineup lab: pick any legal lineup from the roster and see the score and results change live. */
export function LabLineup({ data: d }: { data: LabYear }) {
  const { team, week, tw, pool, picker } = usePick(d);
  const [custom, setCustom] = useState<{ key: string; s: string[] } | null>(null);
  const key = `${team}|${week}`;
  const lineup = tw ? (custom?.key === key ? custom.s : tw.s) : [];
  const byId = new Map(pool.map((p) => [p.pid, p]));
  const name = (pid: string) => d.pl[pid]?.[0] ?? pid;
  const total = lineup.reduce((a, pid) => a + (byId.get(pid)?.pts ?? 0), 0);
  const base = tw ? tw.s.reduce((a, pid) => a + (byId.get(pid)?.pts ?? 0), 0) : 0;
  const score = tw ? tw.t + total - base : 0;
  const set = (s: string[]) => setCustom({ key, s });
  const choose = (slot: number, pid: string) => {
    const next = [...lineup];
    const from = pid ? next.indexOf(pid) : -1;
    if (from >= 0) next[from] = fits(d.slots[from], d.pl[next[slot]]?.[1] ?? "?") && next[slot] ? next[slot] : "";
    next[slot] = pid;
    set(next);
  };
  const benched = pool.filter((p) => !lineup.includes(p.pid)).sort((a, b) => b.pts - a.pts);
  return (
    <div>
      {picker}
      {!tw ? (
        <p className="mt-4 text-fog">That team has no scored lineup for this week.</p>
      ) : (
        <>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button type="button" className="min-h-11 rounded-full border border-chalk/30 px-4 text-sm font-semibold" onClick={() => setCustom(null)}>
              Reset to what was started
            </button>
            <button type="button" className="min-h-11 rounded-full border border-bulb px-4 text-sm font-semibold text-bulb" onClick={() => set(bestFill(d.slots, pool).map((x) => x?.pid ?? ""))}>
              Start the best lineup
            </button>
          </div>
          <p className="num mt-4 text-lg" aria-live="polite">
            New score <span className="font-bold text-bulb">{f1(score)}</span> <span className="text-fog">(was {f1(tw.t)})</span>
          </p>
          <ul className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {d.slots.map((s, i) => (
              <li key={i}>
                <label className="block text-sm text-fog">
                  {slotLabel(s)}
                  <select className={sel} value={lineup[i] ?? ""} onChange={(e) => choose(i, e.target.value)}>
                    <option value="">Empty</option>
                    {pool
                      .filter((p) => fits(s, p.pos))
                      .sort((a, b) => b.pts - a.pts)
                      .map((p) => (
                        <option key={p.pid} value={p.pid}>
                          {name(p.pid)} ({p.pos}) {f1(p.pts)}
                        </option>
                      ))}
                  </select>
                </label>
              </li>
            ))}
          </ul>
          <Verdict d={d} team={team} week={week} score={score} actual={tw.t} tw={tw} />
          <p className="mt-4 text-sm text-fog">
            On the bench: {benched.map((p) => `${name(p.pid)} (${p.pos}) ${f1(p.pts)}`).join(", ") || "nobody"}
          </p>
        </>
      )}
    </div>
  );
}
