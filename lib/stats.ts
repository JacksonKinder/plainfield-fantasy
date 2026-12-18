// Derived league-wide numbers: careers, records, streaks, rivalries.
import { getModel, manager, type Game, type Pair, type TeamSeason } from "./league";

/** Season win rate, ties counting half. Seasons from 2023 on have twice as many games (a median game each week), so
 *  records from different seasons are compared by win rate, never by raw win counts. */
export const seasonPct = (t: Pick<TeamSeason, "wins" | "losses" | "ties">) => {
  const g = t.wins + t.losses + t.ties;
  return g ? (t.wins + t.ties / 2) / g : 0;
};
/** Best season first: higher win rate, then more points. */
export const bySeasonRecord = (a: TeamSeason, b: TeamSeason) => seasonPct(b) - seasonPct(a) || b.pf - a.pf;

export type Career = {
  id: string;
  seasons: number;
  wins: number;
  losses: number;
  ties: number;
  pf: number;
  pa: number;
  games: number; // regular-season weeks played (final scores only)
  ppg: number; // regular-season points a game
  titles: number;
  runnerUps: number;
  playoffs: number;
  luck: number;
  winPct: number;
  bestSeason: { wins: number; losses: number; ties: number; season: number } | null; // by win rate
};

export function careers(): Career[] {
  const m = getModel();
  const map = new Map<string, Career>();
  const regularGames = new Map<string, number>();
  for (const g of m.games) if (g.kind === "regular") for (const side of [g.a, g.b]) regularGames.set(`${g.season}|${side.ownerId}`, (regularGames.get(`${g.season}|${side.ownerId}`) ?? 0) + 1);
  for (const s of m.seasons) {
    for (const t of s.teams) {
      const c =
        map.get(t.ownerId) ??
        { id: t.ownerId, seasons: 0, wins: 0, losses: 0, ties: 0, pf: 0, pa: 0, games: 0, ppg: 0, titles: 0, runnerUps: 0, playoffs: 0, luck: 0, winPct: 0, bestSeason: null };
      c.seasons++;
      c.wins += t.wins;
      c.losses += t.losses;
      c.ties += t.ties;
      c.pf += t.pf;
      c.pa += t.pa;
      c.games += regularGames.get(`${s.year}|${t.ownerId}`) ?? 0;
      c.luck += t.luck;
      if (s.complete) {
        if (t.finish === 1) c.titles++;
        if (t.finish === 2) c.runnerUps++;
      }
      if (t.madePlayoffs) c.playoffs++;
      if (!c.bestSeason || seasonPct(t) > seasonPct(c.bestSeason)) c.bestSeason = { wins: t.wins, losses: t.losses, ties: t.ties, season: t.season };
      map.set(t.ownerId, c);
    }
  }
  const out = [...map.values()];
  for (const c of out) {
    const g = c.wins + c.losses + c.ties;
    c.winPct = g ? (c.wins + c.ties / 2) / g : 0;
    c.ppg = c.games ? c.pf / c.games : 0;
  }
  return out.sort((a, b) => b.titles - a.titles || b.winPct - a.winPct);
}

export type GameLine = {
  season: number;
  week: number;
  label: string | null;
  ownerId: string;
  opponentId: string;
  points: number;
  oppPoints: number;
};

// Completed games only: skips consolation games and any week still being played.
function finishedGames(): Game[] {
  const m = getModel();
  return m.games.filter((g) => {
    if (g.kind === "consolation") return false;
    const s = m.seasons.find((x) => x.year === g.season)!;
    return s.complete || g.week < s.latestWeek;
  });
}

const lines = (gs: Game[]): GameLine[] =>
  gs.flatMap((g) => [
    { season: g.season, week: g.week, label: g.label, ownerId: g.a.ownerId, opponentId: g.b.ownerId, points: g.a.points, oppPoints: g.b.points },
    { season: g.season, week: g.week, label: g.label, ownerId: g.b.ownerId, opponentId: g.a.ownerId, points: g.b.points, oppPoints: g.a.points },
  ]);

export function gameRecords() {
  const gs = finishedGames();
  const all = lines(gs).filter((l) => l.points > 0);
  const highest = [...all].sort((a, b) => b.points - a.points).slice(0, 10);
  const lowest = [...all].sort((a, b) => a.points - b.points).slice(0, 10);
  const winners = all.filter((l) => l.points > l.oppPoints);
  const blowouts = [...winners].sort((a, b) => b.points - b.oppPoints - (a.points - a.oppPoints)).slice(0, 10);
  const closest = [...winners].sort((a, b) => a.points - a.oppPoints - (b.points - b.oppPoints)).slice(0, 10);
  const highLoss = all.filter((l) => l.points < l.oppPoints).sort((a, b) => b.points - a.points).slice(0, 5);
  const lowWin = [...winners].sort((a, b) => a.points - b.points).slice(0, 5);
  return { highest, lowest, blowouts, closest, highLoss, lowWin };
}

export type Streak = { ownerId: string; length: number; from: { season: number; week: number }; to: { season: number; week: number } };

export function streaks() {
  const gs = finishedGames().sort((a, b) => a.season - b.season || a.week - b.week);
  const seq = new Map<string, { r: "W" | "L" | "T"; season: number; week: number }[]>();
  for (const l of lines(gs)) {
    const r = l.points > l.oppPoints ? "W" : l.points < l.oppPoints ? "L" : "T";
    seq.set(l.ownerId, [...(seq.get(l.ownerId) ?? []), { r, season: l.season, week: l.week }]);
  }
  const best = (kind: "W" | "L") => {
    const out: Streak[] = [];
    for (const [ownerId, list] of seq) {
      let cur = 0, start = 0, top: Streak | null = null;
      list.forEach((x, i) => {
        if (x.r === kind) {
          if (cur === 0) start = i;
          cur++;
          if (!top || cur > top.length) top = { ownerId, length: cur, from: { season: list[start].season, week: list[start].week }, to: { season: x.season, week: x.week } };
        } else cur = 0;
      });
      if (top) out.push(top);
    }
    return out.sort((a, b) => b.length - a.length).slice(0, 5);
  };
  return { win: best("W"), loss: best("L") };
}

export function seasonRecords() {
  const m = getModel();
  const done = m.seasons.filter((s) => s.complete).flatMap((s) => s.teams);
  const pick = (cmp: (a: (typeof done)[number], b: (typeof done)[number]) => number) => [...done].sort(cmp).slice(0, 5);
  return {
    mostPoints: pick((a, b) => b.pf - a.pf),
    fewestPoints: pick((a, b) => a.pf - b.pf),
    bestRecord: pick(bySeasonRecord),
    worstRecord: pick((a, b) => bySeasonRecord(b, a)),
    luckiest: pick((a, b) => b.luck - a.luck),
    unluckiest: pick((a, b) => a.luck - b.luck),
    mostConsistent: pick((a, b) => a.weeklyStdev - b.weeklyStdev),
    boomBust: pick((a, b) => b.weeklyStdev - a.weeklyStdev),
  };
}

export function pair(a: string, b: string): Pair {
  return getModel().h2h[`${a}|${b}`] ?? { w: 0, l: 0, t: 0, pf: 0, pa: 0 };
}

export function rivalries() {
  const m = getModel();
  const ids = Object.keys(m.managers);
  const out: { a: string; b: string; games: number; aWins: number; bWins: number; ties: number; margin: number }[] = [];
  for (let i = 0; i < ids.length; i++)
    for (let j = i + 1; j < ids.length; j++) {
      const p = pair(ids[i], ids[j]);
      const games = p.w + p.l + p.t;
      if (!games) continue;
      out.push({ a: ids[i], b: ids[j], games, aWins: p.w, bWins: p.l, ties: p.t, margin: Math.abs(p.w - p.l) });
    }
  return out;
}

export function activeManagers() {
  const m = getModel();
  return Object.values(m.managers)
    .filter((x) => x.active)
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function nameOf(id: string) {
  return manager(id).name;
}
