// Roster churn versus winning: how many moves each team made, how much of its scoring came from players
// it did not draft, and whether any of that lines up with winning. Built at build time.
import { getModel, season as seasonView } from "./league";
import { rawSnapshot, rosterWeeks } from "./analytics";

/* eslint-disable @typescript-eslint/no-explicit-any */

const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

export const EARLY_LAST_WEEK = 7; // weeks 1 to 7 are "early", 8 to the end of the regular season "late"

export function pearson(xs: number[], ys: number[]) {
  const mx = mean(xs);
  const my = mean(ys);
  let sxy = 0, sxx = 0, syy = 0;
  for (let i = 0; i < xs.length; i++) {
    sxy += (xs[i] - mx) * (ys[i] - my);
    sxx += (xs[i] - mx) ** 2;
    syy += (ys[i] - my) ** 2;
  }
  return sxx && syy ? sxy / Math.sqrt(sxx * syy) : 0;
}

export type ChurnRow = {
  season: number;
  ownerId: string;
  teamName: string;
  adds: number;
  drops: number;
  trades: number;
  moves: number; // adds + trades
  earlyMoves: number;
  turnover: number; // share of starting points from players the team did not draft
  allPlay: number; // all-play win rate, regular season
  earlyAllPlay: number;
  lateAllPlay: number;
  wins: number;
  madePlayoffs: boolean;
  finish: number | null;
  complete: boolean;
};

let cache: ChurnRow[] | null = null;
export function churnRows(): ChurnRow[] {
  if (cache) return cache;
  const m = getModel();
  const rows: ChurnRow[] = [];
  // Every team's regular-season score each week, for all-play rates.
  const weekly = new Map<string, number[]>();
  for (const rw of rosterWeeks()) {
    if (rw.week >= seasonView(rw.season).playoffStart || rw.points <= 0) continue;
    const k = `${rw.season}|${rw.week}`;
    weekly.set(k, [...(weekly.get(k) ?? []), rw.points]);
  }
  const allPlayOf = (season: number, week: number, pts: number) => {
    const all = weekly.get(`${season}|${week}`) ?? [];
    const others = all.length - 1;
    if (others <= 0) return 0.5;
    return (all.filter((x) => x < pts).length + (all.filter((x) => x === pts).length - 1) / 2) / others;
  };

  for (const s of rawSnapshot().seasons) {
    const year = Number(s.league.season);
    const sv = seasonView(year);
    const draft = s.drafts.find((d: any) => d.picks.length > 0);
    const drafted = new Map<number, Set<string>>();
    for (const p of draft?.picks ?? []) drafted.set(p.roster_id, (drafted.get(p.roster_id) ?? new Set()).add(String(p.player_id)));
    const count = new Map<number, { adds: number; drops: number; trades: number; early: number }>();
    const bump = (rid: number) => count.get(rid) ?? { adds: 0, drops: 0, trades: 0, early: 0 };
    for (const [wk, list] of Object.entries<any[]>(s.transactions)) {
      const week = Number(wk);
      if (week >= sv.playoffStart) continue;
      for (const t of list) {
        if (t.status !== "complete" || t.type === "commissioner") continue;
        if (t.type === "trade") {
          for (const rid of t.roster_ids ?? []) {
            const c = bump(rid);
            c.trades++;
            if (week <= EARLY_LAST_WEEK) c.early++;
            count.set(rid, c);
          }
          continue;
        }
        for (const rid of Object.values<number>(t.adds ?? {})) {
          const c = bump(rid);
          c.adds++;
          if (week <= EARLY_LAST_WEEK) c.early++;
          count.set(rid, c);
        }
        for (const rid of Object.values<number>(t.drops ?? {})) {
          const c = bump(rid);
          c.drops++;
          count.set(rid, c);
        }
      }
    }
    for (const t of sv.teams) {
      const mine = rosterWeeks().filter((r) => r.season === year && r.rosterId === t.rosterId && r.week < sv.playoffStart && r.points > 0);
      const mineDrafted = drafted.get(t.rosterId) ?? new Set<string>();
      let start = 0, fromOthers = 0;
      for (const r of mine)
        for (const pid of r.starters) {
          const pts = r.pp[pid] ?? 0;
          start += pts;
          if (!mineDrafted.has(pid)) fromOthers += pts;
        }
      const ap = mine.map((r) => ({ week: r.week, v: allPlayOf(year, r.week, r.points) }));
      const c = count.get(t.rosterId) ?? { adds: 0, drops: 0, trades: 0, early: 0 };
      rows.push({
        season: year,
        ownerId: t.ownerId,
        teamName: t.teamName,
        adds: c.adds,
        drops: c.drops,
        trades: c.trades,
        moves: c.adds + c.trades,
        earlyMoves: c.early,
        turnover: start ? fromOthers / start : 0,
        allPlay: t.allPlayGames ? t.allPlayWins / t.allPlayGames : 0,
        earlyAllPlay: mean(ap.filter((x) => x.week <= EARLY_LAST_WEEK).map((x) => x.v)),
        lateAllPlay: mean(ap.filter((x) => x.week > EARLY_LAST_WEEK).map((x) => x.v)),
        wins: t.wins,
        madePlayoffs: t.madePlayoffs,
        finish: sv.complete ? t.finish : null,
        complete: sv.complete,
      });
    }
  }
  return (cache = rows);
}

export function churnSummary() {
  const rows = churnRows();
  const years = [...new Set(rows.map((r) => r.season))];
  const corr = (xs: ChurnRow[]) => {
    // Late all-play with the part explained by early all-play removed (a straight-line fit), so a team
    // simply bouncing back from a slow start does not count as the moves working.
    const ex = xs.map((r) => r.earlyAllPlay);
    const ly = xs.map((r) => r.lateAllPlay);
    const mx = mean(ex);
    const my = mean(ly);
    const vx = mean(ex.map((x) => (x - mx) ** 2));
    const slope = vx ? mean(ex.map((x, i) => (x - mx) * (ly[i] - my))) / vx : 0;
    const resid = ly.map((y, i) => y - (my + slope * (ex[i] - mx)));
    return {
      n: xs.length,
      movesVsAllPlay: pearson(xs.map((r) => r.moves), xs.map((r) => r.allPlay)),
      turnoverVsAllPlay: pearson(xs.map((r) => r.turnover), xs.map((r) => r.allPlay)),
      earlyBadVsEarlyMoves: pearson(ex, xs.map((r) => r.earlyMoves)),
      earlyMovesVsLate: pearson(xs.map((r) => r.earlyMoves), xs.map((r) => r.lateAllPlay - r.earlyAllPlay)),
      earlyMovesVsLateAdj: pearson(xs.map((r) => r.earlyMoves), resid),
    };
  };
  // Quartiles by moves within the whole history.
  const sorted = [...rows].sort((a, b) => a.moves - b.moves);
  const q = 4;
  const quartiles = Array.from({ length: q }, (_, i) => {
    const part = sorted.slice(Math.floor((i * sorted.length) / q), Math.floor(((i + 1) * sorted.length) / q));
    const done = part.filter((r) => r.complete);
    return {
      label: ["Fewest moves", "Below average", "Above average", "Most moves"][i],
      from: part[0]?.moves ?? 0,
      to: part[part.length - 1]?.moves ?? 0,
      teams: part.length,
      allPlay: mean(part.map((r) => r.allPlay)),
      playoffRate: mean(part.map((r) => (r.madePlayoffs ? 1 : 0))),
      titles: done.filter((r) => r.finish === 1).length,
    };
  });
  const byOwner = new Map<string, ChurnRow[]>();
  for (const r of rows) byOwner.set(r.ownerId, [...(byOwner.get(r.ownerId) ?? []), r]);
  const managers = [...byOwner]
    .map(([ownerId, list]) => ({
      ownerId,
      seasons: list.length,
      moves: mean(list.map((r) => r.moves)),
      turnover: mean(list.map((r) => r.turnover)),
      allPlay: mean(list.map((r) => r.allPlay)),
    }))
    .sort((a, b) => b.moves - a.moves);
  return { all: corr(rows), byYear: years.map((y) => ({ year: y, ...corr(rows.filter((r) => r.season === y)) })), quartiles, managers, years };
}
