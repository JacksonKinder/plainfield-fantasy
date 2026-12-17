// Fight night: every head-to-head series scored like a boxing match.
import { getModel, isLeagueGame, isPlacement } from "./league";
import { careers } from "./stats";
import { pairHistory, pairs } from "./lists";
import { rivalryHeat } from "./narrative";
import { eloRatings } from "./analytics";
import { draftDna } from "./identity";

export const KO_MARGIN = 40;
export const SPLIT_MARGIN = 5;
export const TITLE_ROUNDS = ["Wild card", "Semifinals", "Championship"];

type Side = "a" | "b";
export type RoundResult = "Knockout" | "Split decision" | "Decision" | "Draw";
export type FightRound = {
  n: number;
  season: number;
  week: number;
  label: string | null;
  aPts: number;
  bPts: number;
  margin: number;
  winner: Side | null;
  result: RoundResult;
  aCard: number;
  bCard: number;
  playoff: boolean;
};
export type Judge = { title: string; rule: string; a: number; b: number; winner: Side | null; empty: boolean };
export type VerdictKind = "Unanimous decision" | "Split decision" | "Majority decision" | "Draw";
export type Corner = {
  id: string;
  record: [number, number, number];
  titles: number;
  playoffs: number;
  perWeek: number;
  best: { pts: number; season: number; week: number } | null;
  elo: number | null;
  seasons: number;
  reach: number | null;
  h2h: [number, number, number];
};

const r2 = (n: number) => Math.round(n * 100) / 100;

let weekCache: Map<string, { pts: number; n: number; best: Corner["best"] }> | null = null;
/** Points per week and best week from regular-season and title-bracket games that are final. */
function weekly() {
  if (weekCache) return weekCache;
  const m = getModel();
  const out = new Map<string, { pts: number; n: number; best: Corner["best"] }>();
  for (const g of m.games) {
    if (!isLeagueGame(g)) continue;
    const s = m.seasons.find((q) => q.year === g.season)!;
    if (!(s.complete || g.week < (m.nflWeek || s.latestWeek))) continue;
    for (const side of [g.a, g.b]) {
      const w = out.get(side.ownerId) ?? { pts: 0, n: 0, best: null };
      w.pts += side.points;
      w.n++;
      if (!w.best || side.points > w.best.pts) w.best = { pts: side.points, season: g.season, week: g.week };
      out.set(side.ownerId, w);
    }
  }
  return (weekCache = out);
}

function corner(id: string, h2h: [number, number, number]): Corner {
  const c = careers().find((x) => x.id === id)!;
  const w = weekly().get(id);
  const elo = eloRatings().get(id);
  return {
    id,
    record: [c.wins, c.losses, c.ties],
    titles: c.titles,
    playoffs: c.playoffs,
    perWeek: w && w.n ? w.pts / w.n : 0,
    best: w?.best ?? null,
    elo: elo ? Math.round(elo.rating) : null,
    seasons: c.seasons,
    reach: draftDna().find((d) => d.id === id)?.reach ?? null,
    h2h,
  };
}

export function scoreRound(aPts: number, bPts: number) {
  const margin = r2(Math.abs(aPts - bPts));
  const winner: Side | null = aPts > bPts ? "a" : bPts > aPts ? "b" : null;
  if (!winner) return { margin, winner, result: "Draw" as RoundResult, aCard: 10, bCard: 10 };
  const result: RoundResult = margin >= KO_MARGIN ? "Knockout" : margin < SPLIT_MARGIN ? "Split decision" : "Decision";
  const lose = result === "Knockout" ? 8 : 9;
  return { margin, winner, result, aCard: winner === "a" ? 10 : lose, bCard: winner === "b" ? 10 : lose };
}

function judgeOf(title: string, rule: string, a: number, b: number, empty = false): Judge {
  return { title, rule, a, b, winner: empty || a === b ? null : a > b ? "a" : "b", empty };
}

export function verdictOf(judges: Judge[]): { kind: VerdictKind; winner: Side | null } {
  const a = judges.filter((j) => j.winner === "a").length;
  const b = judges.filter((j) => j.winner === "b").length;
  const lead: Side | null = a > b ? "a" : b > a ? "b" : null;
  const top = Math.max(a, b), low = Math.min(a, b);
  if (top === 3) return { kind: "Unanimous decision", winner: lead };
  if (top === 2 && low === 1) return { kind: "Split decision", winner: lead };
  if (top === 2 && low === 0) return { kind: "Majority decision", winner: lead };
  return { kind: "Draw", winner: null };
}

/** One canonical order per pair: the smaller id is corner A. */
export function boutPairs(): [string, string][] {
  return pairs()
    .filter(([a, b]) => meetingsOf(a, b).meetings.length > 0)
    .map(([a, b]) => (a < b ? [a, b] : [b, a]));
}

/** Every meeting that counts: regular season and title-bracket games, without third and fifth place games. */
function meetingsOf(a: string, b: string) {
  const meetings = pairHistory(a, b).meetings.filter((x) => !isPlacement(x));
  const aWins = meetings.filter((x) => x.aPts > x.bPts).length;
  const bWins = meetings.filter((x) => x.aPts < x.bPts).length;
  return { meetings, aWins, bWins, ties: meetings.length - aWins - bWins };
}

export function bout(a: string, b: string) {
  const h = meetingsOf(a, b);
  const rounds: FightRound[] = [...h.meetings]
    .sort((x, y) => x.season - y.season || x.week - y.week)
    .map((x, i) => ({ n: i + 1, season: x.season, week: x.week, label: x.label, aPts: x.aPts, bPts: x.bPts, playoff: TITLE_ROUNDS.includes(x.label ?? ""), ...scoreRound(x.aPts, x.bPts) }));
  const playoff = rounds.filter((r) => r.playoff);
  const judges = [
    judgeOf("Judge 1", "Rounds won", h.aWins, h.bWins),
    judgeOf("Judge 2", "Total points across meetings", r2(rounds.reduce((s, r) => s + r.aPts, 0)), r2(rounds.reduce((s, r) => s + r.bPts, 0))),
    judgeOf("Judge 3", "Playoff meetings won", playoff.filter((r) => r.winner === "a").length, playoff.filter((r) => r.winner === "b").length, playoff.length === 0),
  ];
  const [rivalA, rivalB] = pairs().find(([x, y]) => (x === a && y === b) || (x === b && y === a)) ?? [a, b];
  return {
    a,
    b,
    rounds,
    judges,
    verdict: verdictOf(judges),
    tape: [corner(a, [h.aWins, h.bWins, h.ties]), corner(b, [h.bWins, h.aWins, h.ties])] as [Corner, Corner],
    cards: [rounds.reduce((s, r) => s + r.aCard, 0), rounds.reduce((s, r) => s + r.bCard, 0)] as [number, number],
    rivalryHref: `/rivalries/${encodeURIComponent(rivalA)}/${encodeURIComponent(rivalB)}`,
  };
}
export type Bout = ReturnType<typeof bout>;

export type BoutRow = { a: string; b: string; meetings: number; aWins: number; bWins: number; ties: number; verdict: { kind: VerdictKind; winner: Side | null }; heat: number };

let rowCache: BoutRow[] | null = null;
/** Every bout, most meetings first. */
export function bouts(): BoutRow[] {
  if (rowCache) return rowCache;
  const heat = new Map(rivalryHeat().map((x) => [[x.a, x.b].sort().join("|"), x.score]));
  rowCache = boutPairs()
    .map(([a, b]) => {
      const x = bout(a, b);
      const [w, l, t] = x.tape[0].h2h;
      return { a, b, meetings: x.rounds.length, aWins: w, bWins: l, ties: t, verdict: x.verdict, heat: heat.get(`${a}|${b}`) ?? 0 };
    })
    .sort((p, q) => q.meetings - p.meetings || q.heat - p.heat);
  return rowCache;
}

export function marquee() {
  const all = bouts();
  return {
    most: all.slice(0, 3),
    closest: [...all].sort((p, q) => Math.abs(p.aWins - p.bWins) - Math.abs(q.aWins - q.bWins) || q.meetings - p.meetings || q.heat - p.heat).slice(0, 3),
    hottest: [...all].sort((p, q) => q.heat - p.heat || q.meetings - p.meetings).slice(0, 3),
  };
}
