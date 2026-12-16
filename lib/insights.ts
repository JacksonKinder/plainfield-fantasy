// Game-level insights: clutch, skill vs luck, consistency, greatest games, scoring inflation, schedule difficulty.
// Everything runs at build time from the league model. Simulations use a seeded RNG so output is deterministic.
import { getModel, isLeagueGame, season as seasonView } from "./league";
import { rosterWeeks, rawSnapshot, playerInfo, scheduleSwap } from "./analytics";

/* eslint-disable @typescript-eslint/no-explicit-any */

/* ---------- shared helpers ---------- */
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const stdev = (xs: number[]) => {
  const m = mean(xs);
  return xs.length ? Math.sqrt(mean(xs.map((x) => (x - m) ** 2))) : 0;
};
function quantile(sorted: number[], q: number) {
  if (!sorted.length) return 0;
  const pos = q * (sorted.length - 1);
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
}
const median = (xs: number[]) => quantile([...xs].sort((a, b) => a - b), 0.5);
const result = (a: number, b: number): 0 | 0.5 | 1 => (a > b ? 1 : a === b ? 0.5 : 0);

function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A week is finished if the season is complete or the NFL calendar has moved past it. */
function finished(year: number, week: number) {
  const s = seasonView(year);
  return s.complete || week < (getModel().nflWeek || s.latestWeek);
}

type SG = {
  season: number;
  week: number;
  kind: "regular" | "playoff";
  label: string | null;
  a: { ownerId: string; rosterId: number; points: number };
  b: { ownerId: string; rosterId: number; points: number };
};
let sgCache: SG[] | null = null;
/** Finished head-to-head games that count: regular season and real playoff games (no consolation), oldest first. */
function scoredGames(): SG[] {
  if (sgCache) return sgCache;
  return (sgCache = getModel()
    .games.filter((g) => isLeagueGame(g) && finished(g.season, g.week) && (g.a.points > 0 || g.b.points > 0))
    .map((g) => g as SG)
    .sort((x, y) => x.season - y.season || x.week - y.week));
}

let weekIdx: Map<string, { ownerId: string; points: number }[]> | null = null;
/** Every team's score in a week (bye and consolation teams included), finished weeks only. */
function weekScores(year: number, week: number) {
  if (!weekIdx) {
    weekIdx = new Map();
    for (const r of rosterWeeks()) {
      if (r.points <= 0 || !finished(r.season, r.week)) continue;
      const k = `${r.season}|${r.week}`;
      const list = weekIdx.get(k) ?? [];
      list.push({ ownerId: r.ownerId, points: r.points });
      weekIdx.set(k, list);
    }
  }
  return weekIdx.get(`${year}|${week}`) ?? [];
}

/** Share of the league you would have beaten that week with this score. */
function allPlayRate(year: number, week: number, ownerId: string, points: number) {
  const others = weekScores(year, week).filter((x) => x.ownerId !== ownerId);
  if (!others.length) return 0.5;
  return others.reduce((acc, o) => acc + result(points, o.points), 0) / others.length;
}

/* ---------- 1. clutch ---------- */
export type ClutchBucket = { games: number; wins: number; losses: number; ties: number; expected: number; index: number };
export type ClutchRow = { ownerId: string; close: ClutchBucket; playoff: ClutchBucket; elimination: ClutchBucket; overall: ClutchBucket };

export const CLOSE_MARGIN = 10;
export const ELIMINATION_ROUNDS = ["Wild card", "Semifinals", "Championship"];

const bucket = (): ClutchBucket => ({ games: 0, wins: 0, losses: 0, ties: 0, expected: 0, index: 0 });
function addTo(b: ClutchBucket, r: 0 | 0.5 | 1, expected: number) {
  b.games++;
  if (r === 1) b.wins++;
  else if (r === 0) b.losses++;
  else b.ties++;
  b.expected += expected;
  b.index = b.wins + b.ties / 2 - b.expected;
}

let clutchCache: ClutchRow[] | null = null;
export function clutch(): ClutchRow[] {
  if (clutchCache) return clutchCache;
  const rows = new Map<string, ClutchRow>();
  const get = (id: string) => {
    let r = rows.get(id);
    if (!r) rows.set(id, (r = { ownerId: id, close: bucket(), playoff: bucket(), elimination: bucket(), overall: bucket() }));
    return r;
  };
  for (const g of scoredGames()) {
    const margin = Math.abs(g.a.points - g.b.points);
    const isClose = margin < CLOSE_MARGIN;
    const isPlayoff = g.kind === "playoff";
    const isElim = isPlayoff && g.label != null && ELIMINATION_ROUNDS.includes(g.label);
    if (!isClose && !isPlayoff) continue;
    for (const [me, opp] of [
      [g.a, g.b],
      [g.b, g.a],
    ] as const) {
      const row = get(me.ownerId);
      const r = result(me.points, opp.points);
      const exp = allPlayRate(g.season, g.week, me.ownerId, me.points);
      if (isClose) addTo(row.close, r, exp);
      if (isPlayoff) addTo(row.playoff, r, exp);
      if (isElim) addTo(row.elimination, r, exp);
      addTo(row.overall, r, exp);
    }
  }
  return (clutchCache = [...rows.values()].sort((a, b) => b.overall.index - a.overall.index));
}

/* ---------- 2. skill vs luck ---------- */
export const SIMS = 5000;
export type SimTeam = {
  ownerId: string;
  teamName: string;
  actualWins: number;
  earnedWins: number;
  gifted: number;
  madePlayoffs: boolean;
  playoffChance: number; // 0 to 1, under random schedules
};
export type SimSeason = { year: number; hasMedian: boolean; weeks: number; playoffTeams: number; teams: SimTeam[] };
export type SimAllTime = { ownerId: string; seasons: number; actual: number; earned: number; gifted: number; playoffsActual: number; playoffsExpected: number };

let simCache: { seasons: SimSeason[]; allTime: SimAllTime[] } | null = null;
export function skillVsLuck() {
  if (simCache) return simCache;
  const m = getModel();
  const seasons: SimSeason[] = [];
  for (const s of m.seasons) {
    const regular = scoredGames().filter((g) => g.season === s.year && g.kind === "regular");
    const weeks = [...new Set(regular.map((g) => g.week))].sort((a, b) => a - b);
    if (weeks.length < s.playoffStart - 1) continue; // regular season not finished yet
    const ids = s.teams.map((t) => t.ownerId);
    const n = ids.length;
    const col = new Map(ids.map((id, i) => [id, i]));
    const pts: number[][] = weeks.map(() => new Array(n).fill(NaN));
    weeks.forEach((wk, wi) => {
      for (const g of regular)
        if (g.week === wk) {
          pts[wi][col.get(g.a.ownerId)!] = g.a.points;
          pts[wi][col.get(g.b.ownerId)!] = g.b.points;
        }
    });
    const pf = ids.map((_, i) => pts.reduce((a, w) => a + (Number.isNaN(w[i]) ? 0 : w[i]), 0));
    const medianWins = new Array(n).fill(0);
    if (s.hasMedian)
      pts.forEach((w) => {
        const present = w.filter((x) => !Number.isNaN(x));
        const med = median(present);
        w.forEach((x, i) => {
          if (!Number.isNaN(x)) medianWins[i] += result(x, med);
        });
      });
    const rand = rng(2022_5000 + s.year);
    const present = pts.map((w) => w.map((x, i) => (Number.isNaN(x) ? -1 : i)).filter((i) => i >= 0));
    const winSum = new Array(n).fill(0);
    const inSum = new Array(n).fill(0);
    const order = ids.map((_, i) => i);
    for (let sim = 0; sim < SIMS; sim++) {
      const wins = medianWins.slice();
      for (let wi = 0; wi < weeks.length; wi++) {
        const p = present[wi].slice();
        for (let i = p.length - 1; i > 0; i--) {
          const j = Math.floor(rand() * (i + 1));
          [p[i], p[j]] = [p[j], p[i]];
        }
        for (let k = 0; k + 1 < p.length; k += 2) {
          const x = p[k], y = p[k + 1];
          const r = result(pts[wi][x], pts[wi][y]);
          wins[x] += r;
          wins[y] += 1 - r;
        }
      }
      order.sort((x, y) => wins[y] - wins[x] || pf[y] - pf[x]);
      for (let i = 0; i < n; i++) winSum[i] += wins[i];
      for (let i = 0; i < Math.min(s.playoffTeams, n); i++) inSum[order[i]]++;
    }
    const teams: SimTeam[] = s.teams.map((t) => {
      const i = col.get(t.ownerId)!;
      const actual = t.wins + t.ties / 2;
      const earned = winSum[i] / SIMS;
      return {
        ownerId: t.ownerId,
        teamName: t.teamName,
        actualWins: actual,
        earnedWins: earned,
        gifted: actual - earned,
        madePlayoffs: t.madePlayoffs,
        playoffChance: inSum[i] / SIMS,
      };
    });
    seasons.push({ year: s.year, hasMedian: s.hasMedian, weeks: weeks.length, playoffTeams: s.playoffTeams, teams });
  }
  const acc = new Map<string, SimAllTime>();
  for (const s of seasons)
    for (const t of s.teams) {
      const a = acc.get(t.ownerId) ?? { ownerId: t.ownerId, seasons: 0, actual: 0, earned: 0, gifted: 0, playoffsActual: 0, playoffsExpected: 0 };
      a.seasons++;
      a.actual += t.actualWins;
      a.earned += t.earnedWins;
      a.gifted += t.gifted;
      a.playoffsActual += t.madePlayoffs ? 1 : 0;
      a.playoffsExpected += t.playoffChance;
      acc.set(t.ownerId, a);
    }
  return (simCache = { seasons, allTime: [...acc.values()].sort((a, b) => b.gifted - a.gifted) });
}

/* ---------- 3. consistency ---------- */
export type ConsRow = {
  ownerId: string;
  weeks: number;
  avg: number;
  floor: number; // 25th percentile week
  ceiling: number; // 75th percentile week
  vol: number; // standard deviation of weekly score
  boom: number; // weeks among the top 3 scores in the league
  bust: number; // weeks among the bottom 3 scores in the league
  profile: string;
};

function profile(rows: Omit<ConsRow, "profile">[]): ConsRow[] {
  const vols = rows.map((r) => r.vol).sort((a, b) => a - b);
  const lo = quantile(vols, 1 / 3), hi = quantile(vols, 2 / 3);
  const mid = median(rows.map((r) => r.avg));
  return rows.map((r) => ({
    ...r,
    profile:
      r.vol <= lo ? (r.avg >= mid ? "Steady and strong" : "Steady but modest") : r.vol >= hi ? (r.avg >= mid ? "Boom or bust" : "Erratic and low scoring") : "Balanced",
  }));
}

let consCache: { seasons: { year: number; rows: ConsRow[] }[]; allTime: ConsRow[] } | null = null;
export function consistency() {
  if (consCache) return consCache;
  const sv = getModel().seasons;
  const lines: { season: number; ownerId: string; points: number; boom: boolean; bust: boolean }[] = [];
  for (const s of sv) {
    const byWeek = new Map<number, { ownerId: string; points: number }[]>();
    for (const r of rosterWeeks()) {
      if (r.season !== s.year || r.week >= s.playoffStart || r.points <= 0 || !finished(r.season, r.week)) continue;
      byWeek.set(r.week, [...(byWeek.get(r.week) ?? []), { ownerId: r.ownerId, points: r.points }]);
    }
    for (const list of byWeek.values()) {
      const sorted = [...list].sort((a, b) => b.points - a.points);
      sorted.forEach((x, i) => lines.push({ season: s.year, ownerId: x.ownerId, points: x.points, boom: i < 3, bust: i >= sorted.length - 3 }));
    }
  }
  const summarize = (ls: typeof lines, ownerId: string): Omit<ConsRow, "profile"> => {
    const pts = ls.map((l) => l.points).sort((a, b) => a - b);
    return {
      ownerId,
      weeks: pts.length,
      avg: mean(pts),
      floor: quantile(pts, 0.25),
      ceiling: quantile(pts, 0.75),
      vol: stdev(pts),
      boom: ls.filter((l) => l.boom).length,
      bust: ls.filter((l) => l.bust).length,
    };
  };
  const seasons = sv
    .filter((s) => lines.some((l) => l.season === s.year))
    .map((s) => ({
      year: s.year,
      rows: profile(s.teams.map((t) => summarize(lines.filter((l) => l.season === s.year && l.ownerId === t.ownerId), t.ownerId)).filter((r) => r.weeks > 0)).sort((a, b) => b.avg - a.avg),
    }));
  const owners = [...new Set(lines.map((l) => l.ownerId))];
  const allTime = profile(owners.map((id) => summarize(lines.filter((l) => l.ownerId === id), id))).sort((a, b) => b.avg - a.avg);
  return (consCache = { seasons, allTime });
}

/* ---------- 4. greatest games ---------- */
export type DramaSide = { ownerId: string; rosterId: number; teamName: string; points: number; seed: number };
export type Drama = {
  id: string;
  season: number;
  week: number;
  kind: "regular" | "playoff";
  label: string | null;
  winner: DramaSide; // on a tie, the first listed side
  loser: DramaSide;
  margin: number;
  combined: number;
  parts: { close: number; points: number; stakes: number; upset: number; rivalry: number };
  score: number;
  prior: { winnerWins: number; loserWins: number; ties: number; games: number }; // meetings before this game, from the winner's side
};

export const DRAMA_MAX = { close: 40, points: 20, stakes: 25, upset: 10, rivalry: 5 };
const STAKES: Record<string, number> = { Championship: 25, Semifinals: 18, "Wild card": 12, "Third place": 5, "Fifth place": 3 };
const gameId = (g: { season: number; week: number; a: { rosterId: number }; b: { rosterId: number } }) =>
  `${g.season}-${g.week}-${Math.min(g.a.rosterId, g.b.rosterId)}-${Math.max(g.a.rosterId, g.b.rosterId)}`;

let dramaCache: Drama[] | null = null;
function allDrama(): Drama[] {
  if (dramaCache) return dramaCache;
  const games = scoredGames();
  const combined = games.map((g) => g.a.points + g.b.points).sort((a, b) => a - b);
  const pctile = (v: number) => {
    let lo = 0;
    while (lo < combined.length && combined[lo] < v) lo++;
    return combined.length > 1 ? lo / (combined.length - 1) : 0;
  };
  const side = (g: SG, x: SG["a"]): DramaSide => {
    const t = seasonView(g.season).teams.find((q) => q.rosterId === x.rosterId);
    return { ownerId: x.ownerId, rosterId: x.rosterId, teamName: t?.teamName ?? "Unknown", points: x.points, seed: t?.rank ?? 0 };
  };
  const out: Drama[] = games.map((g, idx) => {
    const aWon = g.a.points >= g.b.points;
    const winner = side(g, aWon ? g.a : g.b);
    const loser = side(g, aWon ? g.b : g.a);
    const margin = Math.abs(g.a.points - g.b.points);
    let ww = 0, lw = 0, ties = 0;
    for (let i = 0; i < idx; i++) {
      const p = games[i];
      const hasW = p.a.ownerId === winner.ownerId || p.b.ownerId === winner.ownerId;
      const hasL = p.a.ownerId === loser.ownerId || p.b.ownerId === loser.ownerId;
      if (!hasW || !hasL) continue;
      const mine = p.a.ownerId === winner.ownerId ? p.a.points : p.b.points;
      const theirs = p.a.ownerId === winner.ownerId ? p.b.points : p.a.points;
      if (mine > theirs) ww++;
      else if (mine < theirs) lw++;
      else ties++;
    }
    const prior = ww + lw + ties;
    const upsetGap = g.kind === "playoff" ? Math.max(0, winner.seed - loser.seed) : 0;
    const parts = {
      close: DRAMA_MAX.close * Math.max(0, 1 - margin / 30),
      points: DRAMA_MAX.points * pctile(g.a.points + g.b.points),
      stakes: g.kind === "playoff" ? (STAKES[g.label ?? ""] ?? 0) : 0,
      upset: DRAMA_MAX.upset * Math.min(1, upsetGap / 5),
      rivalry: prior ? DRAMA_MAX.rivalry * Math.min(1, prior / 8) * (1 - Math.abs(ww - lw) / prior) : 0,
    };
    return {
      id: gameId(g),
      season: g.season,
      week: g.week,
      kind: g.kind,
      label: g.label,
      winner,
      loser,
      margin,
      combined: g.a.points + g.b.points,
      parts,
      score: parts.close + parts.points + parts.stakes + parts.upset + parts.rivalry,
      prior: { winnerWins: ww, loserWins: lw, ties, games: prior },
    };
  });
  return (dramaCache = out);
}

export function greatestGames(): Drama[] {
  return [...allDrama()].sort((a, b) => b.score - a.score || a.margin - b.margin).slice(0, 25);
}
export function dramaById(id: string) {
  return greatestGames().find((g) => g.id === id);
}

export type SlotLine = { slot: string; pid: string; name: string; pos: string; points: number; linked: boolean };
function startingLineup(year: number, week: number, rosterId: number): SlotLine[] {
  const s = rawSnapshot().seasons.find((x: any) => Number(x.league.season) === year);
  const m = s?.matchups?.[String(week)]?.find((x: any) => x.roster_id === rosterId);
  if (!m) return [];
  const slots: string[] = (s.league.roster_positions as string[]).filter((p) => !["BN", "IR", "TAXI"].includes(p));
  const starters: string[] = m.starters ?? [];
  const sp: number[] = m.starters_points ?? [];
  return starters.map((pid, i) => {
    const slot = slots[i] ?? "?";
    const empty = !pid || pid === "0";
    const known = !empty && !!rawSnapshot().players[pid];
    const info = playerInfo(pid);
    return {
      slot,
      pid,
      name: empty ? "Empty slot" : known ? info.name : slot === "DEF" ? `${pid} defense` : info.name,
      pos: empty ? "" : known ? info.pos : slot,
      points: sp[i] ?? m.players_points?.[pid] ?? 0,
      linked: known && slot !== "DEF" && slot !== "K",
    };
  });
}
export function replay(g: Drama) {
  const w = startingLineup(g.season, g.week, g.winner.rosterId);
  const l = startingLineup(g.season, g.week, g.loser.rosterId);
  const rows = Math.max(w.length, l.length);
  const slots = Array.from({ length: rows }, (_, i) => {
    const a = w[i], b = l[i];
    const edge = a && b ? a.points - b.points : 0;
    return { a, b, winner: edge > 0 ? ("a" as const) : edge < 0 ? ("b" as const) : null, edge };
  });
  return {
    slots,
    winnerSlotWins: slots.filter((x) => x.winner === "a").length,
    loserSlotWins: slots.filter((x) => x.winner === "b").length,
    bestSlot: [...slots].filter((x) => x.a && x.b).sort((x, y) => Math.abs(y.edge) - Math.abs(x.edge))[0] ?? null,
  };
}

/* ---------- 5. scoring inflation ---------- */
export type EraSeason = {
  year: number;
  games: number;
  mean: number;
  median: number;
  stdev: number;
  top: { ownerId: string; week: number; points: number };
  index: number; // season mean divided by the all-time mean
  lineup: string;
};
export type EraWeek = { ownerId: string; season: number; week: number; label: string | null; raw: number; adjusted: number; rawRank: number; adjRank: number };
export type EraChamp = { season: number; ownerId: string; teamName: string; raw: number; adjusted: number; aboveAvg: number; rawRank: number; adjRank: number };

let eraCache: { seasons: EraSeason[]; allTimeMean: number; weeks: EraWeek[]; weeksByRaw: EraWeek[]; champions: EraChamp[] } | null = null;
export function inflation() {
  if (eraCache) return eraCache;
  const m = getModel();
  const tw = scoredGames().flatMap((g) => [
    { season: g.season, week: g.week, kind: g.kind, label: g.label, ownerId: g.a.ownerId, points: g.a.points },
    { season: g.season, week: g.week, kind: g.kind, label: g.label, ownerId: g.b.ownerId, points: g.b.points },
  ]);
  const regular = tw.filter((x) => x.kind === "regular");
  const allTimeMean = mean(regular.map((x) => x.points));
  const seasons: EraSeason[] = m.seasons
    .filter((s) => regular.some((x) => x.season === s.year))
    .map((s) => {
      const reg = regular.filter((x) => x.season === s.year);
      const pts = reg.map((x) => x.points);
      const top = tw.filter((x) => x.season === s.year).sort((a, b) => b.points - a.points)[0];
      const counts = new Map<string, number>();
      for (const p of s.rosterPositions) if (p !== "BN") counts.set(p, (counts.get(p) ?? 0) + 1);
      return {
        year: s.year,
        games: reg.length,
        mean: mean(pts),
        median: median(pts),
        stdev: stdev(pts),
        top: { ownerId: top.ownerId, week: top.week, points: top.points },
        index: mean(pts) / allTimeMean,
        lineup: [...counts].map(([p, c]) => (c > 1 ? `${c} ${p}` : p)).join(", "),
      };
    });
  const meanOf = (y: number) => seasons.find((s) => s.year === y)!.mean;
  const adj = (y: number, p: number) => (p / meanOf(y)) * allTimeMean;
  const top = tw.map((x) => ({ ...x, adjusted: adj(x.season, x.points) }));
  const rawOrder = [...top].sort((a, b) => b.points - a.points).slice(0, 400);
  const adjOrder = [...top].sort((a, b) => b.adjusted - a.adjusted).slice(0, 400);
  const rawRank = new Map(rawOrder.map((x, i) => [`${x.season}|${x.week}|${x.ownerId}`, i + 1]));
  const adjRank = new Map(adjOrder.map((x, i) => [`${x.season}|${x.week}|${x.ownerId}`, i + 1]));
  const pick = (list: typeof top): EraWeek[] =>
    list.slice(0, 20).map((x) => {
      const k = `${x.season}|${x.week}|${x.ownerId}`;
      return { ownerId: x.ownerId, season: x.season, week: x.week, label: x.label, raw: x.points, adjusted: x.adjusted, rawRank: rawRank.get(k) ?? 0, adjRank: adjRank.get(k) ?? 0 };
    });
  const weeks = pick(adjOrder);
  const weeksByRaw = pick(rawOrder);
  const champs = m.seasons
    .filter((s) => s.complete && s.champion && seasons.some((q) => q.year === s.year))
    .map((s) => {
      const t = s.teams.find((x) => x.ownerId === s.champion)!;
      return { season: s.year, ownerId: t.ownerId, teamName: t.teamName, raw: t.weeklyAvg, adjusted: adj(s.year, t.weeklyAvg), aboveAvg: t.weeklyAvg / meanOf(s.year) - 1 };
    });
  const rr = [...champs].sort((a, b) => b.raw - a.raw);
  const ar = [...champs].sort((a, b) => b.adjusted - a.adjusted);
  const champions: EraChamp[] = ar.map((c) => ({ ...c, rawRank: rr.indexOf(rr.find((x) => x.season === c.season)!) + 1, adjRank: ar.indexOf(c) + 1 }));
  return (eraCache = { seasons, allTimeMean, weeks, weeksByRaw, champions });
}

/* ---------- 6. schedule difficulty ---------- */
export type ScheduleRow = {
  ownerId: string;
  teamName: string;
  wins: number; // real record against own schedule (no median games)
  losses: number;
  easiness: number; // average win share of the other 11 teams if they had played this schedule
  rank: number; // 1 = hardest
};
export function scheduleDifficulty(year: number) {
  const s = seasonView(year);
  const { ids, grid } = scheduleSwap(year);
  const rows: ScheduleRow[] = ids.map((b) => {
    const shares = ids
      .filter((a) => a !== b)
      .map((a) => {
        const c = grid[a][b];
        return c.w + c.l ? c.w / (c.w + c.l) : 0.5;
      });
    const t = s.teams.find((x) => x.ownerId === b)!;
    return { ownerId: b, teamName: t.teamName, wins: grid[b][b].w, losses: grid[b][b].l, easiness: mean(shares), rank: 0 };
  });
  rows.sort((a, b) => a.easiness - b.easiness);
  rows.forEach((r, i) => (r.rank = i + 1));
  return { ids, grid, rows };
}
