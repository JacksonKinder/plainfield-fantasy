// Phase 2 analytics: lineup efficiency, power rankings, Elo, schedule swap, playoff odds,
// draft value, trade and waiver value. All computed at build time from data/snapshot.json.
import fs from "node:fs";
import path from "node:path";
import { getModel, isFinalWeek, season as seasonView, type SeasonView } from "./league";

/* eslint-disable @typescript-eslint/no-explicit-any */

let rawCache: any;
function raw(): any {
  return (rawCache ??= JSON.parse(fs.readFileSync(path.join(process.cwd(), "data/snapshot.json"), "utf8")));
}

export function rawSnapshot(): any {
  return raw();
}

export function playerInfo(pid: string): { name: string; pos: string; team: string } {
  return raw().players[pid] ?? { name: `Player ${pid}`, pos: "?", team: "" };
}
export const pLabel = (pid: string) => {
  const p = playerInfo(pid);
  return `${p.name} (${p.pos})`;
};

const r1 = (n: number) => Math.round(n * 10) / 10;
const r2 = (n: number) => Math.round(n * 100) / 100;
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const sd = (xs: number[]) => {
  const m = mean(xs);
  return xs.length ? Math.sqrt(mean(xs.map((x) => (x - m) ** 2))) : 0;
};

/* ---------- roster-weeks: one row per team per scored week ---------- */
export type RW = {
  season: number;
  week: number;
  rosterId: number;
  ownerId: string;
  points: number;
  starters: string[];
  players: string[];
  pp: Record<string, number>;
};

let rwCache: RW[] | null = null;
export function rosterWeeks(): RW[] {
  if (rwCache) return rwCache;
  const out: RW[] = [];
  for (const s of raw().seasons) {
    const year = Number(s.league.season);
    const ownerOf: Record<number, string> = Object.fromEntries(s.rosters.map((x: any) => [x.roster_id, x.owner_id ?? `unowned-${x.roster_id}`]));
    for (const [wk, list] of Object.entries<any[]>(s.matchups)) {
      if (!list.some((m) => m.points > 0)) continue;
      // Sleeper keeps scoring after the league's last week (NFL week 18). No league games are played then, so skip it.
      if (!list.some((m) => m.matchup_id != null)) continue;
      if (!isFinalWeek(year, Number(wk))) continue; // a week still being played has partial scores
      for (const m of list)
        out.push({
          season: year,
          week: Number(wk),
          rosterId: m.roster_id,
          ownerId: ownerOf[m.roster_id],
          points: m.points ?? 0,
          starters: (m.starters ?? []).filter((x: string) => x && x !== "0"),
          players: m.players ?? [],
          pp: m.players_points ?? {},
        });
    }
  }
  return (rwCache = out);
}

const ptsIndex = (() => {
  let idx: Map<string, number> | null = null;
  return () => {
    if (idx) return idx;
    idx = new Map();
    for (const rw of rosterWeeks()) for (const [pid, pts] of Object.entries(rw.pp)) idx.set(`${rw.season}|${rw.week}|${pid}`, pts);
    return idx;
  };
})();

const lastWeek = (year: number) => Math.max(...rosterWeeks().filter((r) => r.season === year).map((r) => r.week));

/* ---------- lineup efficiency ---------- */
const FLEX: Record<string, string[]> = {
  FLEX: ["RB", "WR", "TE"],
  SUPER_FLEX: ["QB", "RB", "WR", "TE"],
  REC_FLEX: ["WR", "TE"],
  WRRB_FLEX: ["RB", "WR"],
};

function optimal(rw: RW, slots: string[]) {
  const pool = rw.players.map((p) => ({ p, pos: playerInfo(p).pos, pts: rw.pp[p] ?? 0 })).sort((a, b) => b.pts - a.pts);
  const used = new Set<string>();
  let total = 0;
  const take = (ok: (pos: string) => boolean) => {
    const c = pool.find((x) => !used.has(x.p) && ok(x.pos));
    if (c) {
      used.add(c.p);
      total += c.pts;
    }
  };
  const live = slots.filter((s) => !["BN", "IR", "TAXI"].includes(s));
  for (const s of live.filter((x) => !FLEX[x])) take((pos) => pos === s);
  for (const s of live.filter((x) => FLEX[x])) take((pos) => FLEX[s].includes(pos));
  return { total, picks: [...used] };
}

export type LineupWeek = {
  season: number;
  week: number;
  ownerId: string;
  actual: number;
  best: number;
  gap: number;
  benchedStars: string[]; // players in the best lineup that sat
  startedDuds: string[]; // starters who were not in the best lineup
};
export type LineupTeam = { ownerId: string; teamName: string; actual: number; best: number; efficiency: number; left: number; perfectWeeks: number; weeks: number };

export function lineups(year: number) {
  const s = seasonView(year);
  const regular = rosterWeeks().filter((r) => r.season === year && r.week < s.playoffStart);
  const weeks: LineupWeek[] = regular.map((rw) => {
    const o = optimal(rw, s.rosterPositions);
    const actual = rw.starters.reduce((a, p) => a + (rw.pp[p] ?? 0), 0);
    const startedSet = new Set(rw.starters);
    return {
      season: year,
      week: rw.week,
      ownerId: rw.ownerId,
      actual: r2(actual),
      best: r2(o.total),
      gap: r2(Math.max(0, o.total - actual)),
      benchedStars: o.picks.filter((p) => !startedSet.has(p)).map((p) => `${pLabel(p)} ${r1(rw.pp[p] ?? 0)}`),
      startedDuds: rw.starters.filter((p) => !o.picks.includes(p)).map((p) => `${pLabel(p)} ${r1(rw.pp[p] ?? 0)}`),
    };
  });
  const teams: LineupTeam[] = s.teams.map((t) => {
    const mine = weeks.filter((w) => w.ownerId === t.ownerId);
    const actual = mine.reduce((a, w) => a + w.actual, 0);
    const best = mine.reduce((a, w) => a + w.best, 0);
    return {
      ownerId: t.ownerId,
      teamName: t.teamName,
      actual: r1(actual),
      best: r1(best),
      efficiency: best ? actual / best : 0,
      left: r1(best - actual),
      perfectWeeks: mine.filter((w) => w.gap < 0.01).length,
      weeks: mine.length,
    };
  });
  teams.sort((a, b) => b.efficiency - a.efficiency);
  const mistakes = [...weeks].sort((a, b) => b.gap - a.gap).slice(0, 10);
  return { teams, mistakes, weeks };
}

/* ---------- power rankings ---------- */
export type PowerRow = {
  ownerId: string;
  teamName: string;
  rank: number;
  move: number | null;
  allPlay: number;
  last4: number;
  seasonAvg: number;
  winPct: number;
  elo: number;
  blurb: string;
};

function zs(xs: number[]) {
  const m = mean(xs);
  const s = sd(xs) || 1;
  return xs.map((x) => (x - m) / s);
}

function powerAt(year: number, week: number) {
  const s = seasonView(year);
  const rws = rosterWeeks().filter((r) => r.season === year && r.week <= week && r.week < s.playoffStart);
  const m = getModel();
  const games = m.games.filter((g) => g.season === year && g.kind === "regular" && g.week <= week);
  const rows = s.teams.map((t) => {
    const mine = rws.filter((r) => r.ownerId === t.ownerId).sort((a, b) => a.week - b.week);
    let apW = 0, apG = 0;
    for (const r of mine) {
      for (const o of rws.filter((x) => x.week === r.week && x.ownerId !== t.ownerId)) {
        apG++;
        apW += r.points > o.points ? 1 : r.points === o.points ? 0.5 : 0;
      }
    }
    const g = games.filter((x) => x.a.ownerId === t.ownerId || x.b.ownerId === t.ownerId);
    let w = 0;
    for (const x of g) {
      const me = x.a.ownerId === t.ownerId ? x.a : x.b;
      const them = me === x.a ? x.b : x.a;
      w += me.points > them.points ? 1 : me.points === them.points ? 0.5 : 0;
    }
    return {
      ownerId: t.ownerId,
      teamName: t.teamName,
      allPlay: apG ? apW / apG : 0,
      last4: mean(mine.slice(-4).map((r) => r.points)),
      seasonAvg: mean(mine.map((r) => r.points)),
      winPct: g.length ? w / g.length : 0,
    };
  });
  const za = zs(rows.map((r) => r.allPlay));
  const zl = zs(rows.map((r) => r.last4));
  const zw = zs(rows.map((r) => r.winPct));
  return rows
    .map((r, i) => ({ ...r, score: 0.45 * za[i] + 0.35 * zl[i] + 0.2 * zw[i] }))
    .sort((a, b) => b.score - a.score);
}

export function powerRankings(year: number): PowerRow[] {
  const s = seasonView(year);
  const week = Math.min(s.latestWeek, s.playoffStart - 1);
  const now = powerAt(year, week);
  const before = week > 1 ? powerAt(year, week - 1) : null;
  const elo = eloRatings();
  return now.map((r, i) => {
    const prev = before ? before.findIndex((x) => x.ownerId === r.ownerId) + 1 : 0;
    const trend = r.last4 - r.seasonAvg;
    const blurb =
      `${r.teamName} scores ${r1(r.last4)} a week over the last four weeks, ` +
      (Math.abs(trend) < 2 ? "right on its season pace" : trend > 0 ? `${r1(trend)} above its season pace` : `${r1(-trend)} below its season pace`) +
      `. It would beat ${(r.allPlay * 100).toFixed(0)}% of the league in a typical week and has a ${(r.winPct * 100).toFixed(0)}% win rate.`;
    return {
      ownerId: r.ownerId,
      teamName: r.teamName,
      rank: i + 1,
      move: prev ? prev - (i + 1) : null,
      allPlay: r.allPlay,
      last4: r1(r.last4),
      seasonAvg: r1(r.seasonAvg),
      winPct: r.winPct,
      elo: Math.round(elo.get(r.ownerId)?.rating ?? 1500),
      blurb,
    };
  });
}

/* ---------- manager Elo ---------- */
export type Elo = { rating: number; peak: number; games: number };
let eloCache: Map<string, Elo> | null = null;
export function eloRatings(): Map<string, Elo> {
  if (eloCache) return eloCache;
  const m = getModel();
  const map = new Map<string, Elo>();
  const get = (id: string) => map.get(id) ?? { rating: 1500, peak: 1500, games: 0 };
  const games = m.games.filter((g) => g.kind !== "consolation").sort((a, b) => a.season - b.season || a.week - b.week);
  for (const g of games) {
    const s = m.seasons.find((x) => x.year === g.season)!;
    if (!s.complete && g.week >= s.latestWeek && m.nflWeek && g.week >= m.nflWeek) continue;
    const a = get(g.a.ownerId), b = get(g.b.ownerId);
    const ea = 1 / (1 + 10 ** ((b.rating - a.rating) / 400));
    const sa = g.a.points > g.b.points ? 1 : g.a.points < g.b.points ? 0 : 0.5;
    const K = 20;
    a.rating += K * (sa - ea);
    b.rating += K * (1 - sa - (1 - ea));
    a.games++;
    b.games++;
    a.peak = Math.max(a.peak, a.rating);
    b.peak = Math.max(b.peak, b.rating);
    map.set(g.a.ownerId, a);
    map.set(g.b.ownerId, b);
  }
  return (eloCache = map);
}

/* ---------- schedule swap ---------- */
export function scheduleSwap(year: number) {
  const s = seasonView(year);
  const m = getModel();
  const games = m.games.filter((g) => g.season === year && g.kind === "regular");
  const weeks = [...new Set(games.map((g) => g.week))].sort((a, b) => a - b);
  const ids = s.teams.map((t) => t.ownerId);
  const oppOf = (week: number, id: string) => {
    const g = games.find((x) => x.week === week && (x.a.ownerId === id || x.b.ownerId === id));
    if (!g) return null;
    return g.a.ownerId === id ? g.b : g.a;
  };
  const score = (week: number, id: string) => {
    const g = games.find((x) => x.week === week && (x.a.ownerId === id || x.b.ownerId === id));
    return g ? (g.a.ownerId === id ? g.a.points : g.b.points) : null;
  };
  const grid: Record<string, Record<string, { w: number; l: number }>> = {};
  for (const a of ids) {
    grid[a] = {};
    for (const b of ids) {
      let w = 0, l = 0;
      for (const wk of weeks) {
        const mine = score(wk, a);
        const opp = oppOf(wk, b);
        if (mine == null || !opp) continue;
        const theirs = opp.ownerId === a ? score(wk, b) : opp.points;
        if (theirs == null) continue;
        if (mine > theirs) w++;
        else if (mine < theirs) l++;
      }
      grid[a][b] = { w, l };
    }
  }
  return { ids, grid };
}

/* ---------- playoff / title odds (Monte Carlo) ---------- */
function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type OddsRow = { ownerId: string; teamName: string; seed: number; mean: number; stdev: number; semis: number; final: number; title: number };

export function playoffOdds(sims = 20000) {
  const s: SeasonView = getModel().current;
  const regular = rosterWeeks().filter((r) => r.season === s.year && r.week < s.playoffStart);
  const params = new Map<string, { m: number; sd: number }>();
  for (const t of s.teams) {
    const pts = regular.filter((r) => r.ownerId === t.ownerId).sort((a, b) => a.week - b.week).map((r) => r.points);
    params.set(t.ownerId, { m: 0.5 * mean(pts) + 0.5 * mean(pts.slice(-6)), sd: Math.max(18, sd(pts)) });
  }
  const games = [...s.bracket].sort((a, b) => a.round - b.round || a.id - b.id);
  const maxRound = Math.max(...games.map((g) => g.round));
  const tally = new Map<string, { semis: number; final: number; title: number }>();
  const bump = (id: string, k: "semis" | "final" | "title") => {
    const t = tally.get(id) ?? { semis: 0, final: 0, title: 0 };
    t[k]++;
    tally.set(id, t);
  };
  const rand = rng(20261215);
  const normal = () => Math.sqrt(-2 * Math.log(rand() || 1e-9)) * Math.cos(2 * Math.PI * rand());
  const undecided = games.some((g) => !g.winner);
  const resolve = (slot: (typeof games)[number]["slots"][number], res: Map<number, { w: string; l: string }>) => {
    if (slot.ownerId) return slot.ownerId;
    const mt = slot.from?.match(/(Winner|Loser) of game (\d+)/);
    if (!mt) return null;
    const r = res.get(Number(mt[2]));
    return r ? (mt[1] === "Winner" ? r.w : r.l) : null;
  };
  for (let i = 0; i < sims; i++) {
    const res = new Map<number, { w: string; l: string }>();
    for (const g of games) {
      const a = resolve(g.slots[0], res), b = resolve(g.slots[1], res);
      if (!a || !b) continue;
      let w = a, l = b;
      if (g.winner) {
        w = g.winner;
        l = g.winner === a ? b : a;
      } else {
        const pa = params.get(a)!, pb = params.get(b)!;
        if (pb.m + pb.sd * normal() > pa.m + pa.sd * normal()) [w, l] = [b, a];
      }
      res.set(g.id, { w, l });
      const isFinal = g.label === "Championship";
      if (isFinal) {
        bump(a, "final");
        bump(b, "final");
        bump(w, "title");
      }
      if (g.label === "Semifinals") {
        bump(a, "semis");
        bump(b, "semis");
      }
    }
  }
  const byeSemis = new Set<string>();
  for (const g of games.filter((x) => x.label === "Semifinals")) for (const sl of g.slots) if (sl.ownerId) byeSemis.add(sl.ownerId);
  const rows: OddsRow[] = s.teams
    .filter((t) => t.madePlayoffs)
    .map((t) => {
      const tl = tally.get(t.ownerId) ?? { semis: 0, final: 0, title: 0 };
      const p = params.get(t.ownerId)!;
      return {
        ownerId: t.ownerId,
        teamName: t.teamName,
        seed: t.rank,
        mean: r1(p.m),
        stdev: r1(p.sd),
        semis: byeSemis.has(t.ownerId) ? 1 : tl.semis / sims,
        final: tl.final / sims,
        title: tl.title / sims,
      };
    })
    .sort((a, b) => b.title - a.title);
  return { season: s.year, rows, undecided, sims, maxRound };
}

/* ---------- draft lab ---------- */
export type DraftPick = {
  pick: number;
  round: number;
  ownerId: string;
  pid: string;
  name: string;
  pos: string;
  pts: number;
  expected: number;
  value: number;
  posValue: number; // points above the average of the nearest picks at the same position
};

export function draftLab(year: number) {
  const s = raw().seasons.find((x: any) => Number(x.league.season) === year);
  const sv = seasonView(year);
  const ownerOf: Record<number, string> = Object.fromEntries(s.rosters.map((x: any) => [x.roster_id, x.owner_id ?? `unowned-${x.roster_id}`]));
  const draft = s.drafts.find((d: any) => d.picks.length > 0);
  if (!draft) return null;
  const season = rosterWeeks().filter((r) => r.season === year && r.week < sv.playoffStart);
  const total = new Map<string, number>();
  for (const r of season) for (const [pid, p] of Object.entries(r.pp)) total.set(pid, (total.get(pid) ?? 0) + p);
  const base = draft.picks.map((p: any) => ({
    pick: p.pick_no as number,
    round: p.round as number,
    ownerId: ownerOf[p.roster_id],
    pid: String(p.player_id),
    pts: r1(total.get(String(p.player_id)) ?? 0),
  }));
  const picks: DraftPick[] = base.map((b: any) => {
    const near = base.filter((x: any) => x.pick !== b.pick && Math.abs(x.pick - b.pick) <= 6).map((x: any) => x.pts);
    const expected = mean(near);
    const info = playerInfo(b.pid);
    const peers = base
      .filter((x: any) => x.pick !== b.pick && playerInfo(x.pid).pos === info.pos)
      .sort((x: any, y: any) => Math.abs(x.pick - b.pick) - Math.abs(y.pick - b.pick))
      .slice(0, 6)
      .map((x: any) => x.pts);
    const posExpected = peers.length ? mean(peers) : expected;
    return { ...b, name: info.name, pos: info.pos, expected: r1(expected), value: r1(b.pts - expected), posValue: r1(b.pts - posExpected) };
  });
  const byOwner = new Map<string, DraftPick[]>();
  for (const p of picks) byOwner.set(p.ownerId, [...(byOwner.get(p.ownerId) ?? []), p]);
  const grades = [...byOwner.entries()]
    .map(([ownerId, ps]) => ({
      ownerId,
      total: r1(ps.reduce((a, p) => a + p.value, 0)),
      totalPos: r1(ps.reduce((a, p) => a + p.posValue, 0)),
      avg: r1(mean(ps.map((p) => p.value))),
      best: [...ps].sort((a, b) => b.value - a.value)[0],
      worst: [...ps].filter((p) => p.round <= 10).sort((a, b) => a.value - b.value)[0],
    }))
    .sort((a, b) => b.total - a.total);
  const steals = [...picks].sort((a, b) => b.value - a.value).slice(0, 10);
  const busts = [...picks].filter((p) => p.round <= 8).sort((a, b) => a.value - b.value).slice(0, 10);
  const positions = ["QB", "RB", "WR", "TE", "K", "DEF"];
  const rounds = [...new Set(picks.map((p) => p.round))].sort((a, b) => a - b);
  const mix = rounds.map((r) => ({
    round: r,
    counts: Object.fromEntries(positions.map((pos) => [pos, picks.filter((p) => p.round === r && p.pos === pos).length])) as Record<string, number>,
    avgPts: r1(mean(picks.filter((p) => p.round === r).map((p) => p.pts))),
  }));
  return { grades, steals, busts, mix, positions, partial: !sv.complete };
}

/* ---------- trades ---------- */
export type TradeSide = { ownerId: string; gets: string[]; gives: string[]; getPts: number; givePts: number; net: number };
export type TradeRow = { season: number; week: number; when: number; sides: TradeSide[]; winner: string | null; margin: number; picks: string[] };

export function trades() {
  const idx = ptsIndex();
  const rows: TradeRow[] = [];
  for (const s of raw().seasons) {
    const year = Number(s.league.season);
    const ownerOf: Record<number, string> = Object.fromEntries(s.rosters.map((x: any) => [x.roster_id, x.owner_id ?? `unowned-${x.roster_id}`]));
    const last = lastWeek(year);
    for (const [wk, list] of Object.entries<any[]>(s.transactions)) {
      for (const t of list) {
        if (t.type !== "trade" || t.status !== "complete") continue;
        const week = Number(wk);
        const pts = (pid: string) => {
          let sum = 0;
          for (let w = Math.max(week, 1); w <= last; w++) sum += idx.get(`${year}|${w}|${pid}`) ?? 0;
          return sum;
        };
        const sides: TradeSide[] = (t.roster_ids as number[]).map((rid) => {
          const gets = Object.entries<number>(t.adds ?? {}).filter(([, to]) => to === rid).map(([p]) => p);
          const gives = Object.entries<number>(t.drops ?? {}).filter(([, from]) => from === rid).map(([p]) => p);
          const getPts = gets.reduce((a, p) => a + pts(p), 0);
          const givePts = gives.reduce((a, p) => a + pts(p), 0);
          return {
            ownerId: ownerOf[rid],
            gets: gets.map(pLabel),
            gives: gives.map(pLabel),
            getPts: r1(getPts),
            givePts: r1(givePts),
            net: r1(getPts - givePts),
          };
        });
        const sorted = [...sides].sort((a, b) => b.net - a.net);
        const margin = sides.length === 2 ? Math.abs(sides[0].net - sides[1].net) / 2 : 0;
        rows.push({
          season: year,
          week,
          when: t.created,
          sides,
          winner: sides.length === 2 && sorted[0].net > sorted[1].net ? sorted[0].ownerId : null,
          margin: r1(Math.abs(sorted[0].net)),
          picks: (t.draft_picks ?? []).map((d: any) => `${d.season} round ${d.round} pick (${ownerOf[d.previous_owner_id]} to ${ownerOf[d.owner_id]})`),
        });
      }
    }
  }
  rows.sort((a, b) => b.when - a.when);
  const board = new Map<string, { ownerId: string; trades: number; wins: number; losses: number; net: number }>();
  for (const r of rows)
    for (const sd of r.sides) {
      const b = board.get(sd.ownerId) ?? { ownerId: sd.ownerId, trades: 0, wins: 0, losses: 0, net: 0 };
      b.trades++;
      b.net += sd.net;
      if (r.winner === sd.ownerId) b.wins++;
      else if (r.winner) b.losses++;
      board.set(sd.ownerId, b);
    }
  const leaderboard = [...board.values()].map((b) => ({ ...b, net: r1(b.net) })).sort((a, b) => b.net - a.net);
  const pairs = new Map<string, number>();
  for (const r of rows) {
    if (r.sides.length === 2) {
      const k = [r.sides[0].ownerId, r.sides[1].ownerId].sort().join("|");
      pairs.set(k, (pairs.get(k) ?? 0) + 1);
    }
  }
  const partners = [...pairs.entries()].map(([k, n]) => ({ a: k.split("|")[0], b: k.split("|")[1], n })).sort((a, b) => b.n - a.n).slice(0, 8);
  return { rows, leaderboard, partners };
}

/* ---------- waiver and free-agent pickups ---------- */
export type Pickup = { season: number; week: number; ownerId: string; pid: string; started: number; total: number; weeksStarted: number; kind: string };

export function pickups() {
  const all = rosterWeeks();
  const out: Pickup[] = [];
  for (const s of raw().seasons) {
    const year = Number(s.league.season);
    const last = lastWeek(year);
    const rws = all.filter((r) => r.season === year);
    const ownerOf: Record<number, string> = Object.fromEntries(s.rosters.map((x: any) => [x.roster_id, x.owner_id ?? `unowned-${x.roster_id}`]));
    for (const [wk, list] of Object.entries<any[]>(s.transactions)) {
      for (const t of list) {
        if (t.status !== "complete" || (t.type !== "waiver" && t.type !== "free_agent")) continue;
        for (const [pid, rid] of Object.entries<number>(t.adds ?? {})) {
          let started = 0, total = 0, weeksStarted = 0, on = false;
          for (let w = Math.max(Number(wk), 1); w <= last; w++) {
            const rw = rws.find((r) => r.week === w && r.rosterId === rid);
            if (rw?.players.includes(pid)) {
              on = true;
              const p = rw.pp[pid] ?? 0;
              total += p;
              if (rw.starters.includes(pid)) {
                started += p;
                weeksStarted++;
              }
            } else if (on) break;
          }
          out.push({ season: year, week: Number(wk), ownerId: ownerOf[rid], pid, started: r1(started), total: r1(total), weeksStarted, kind: t.type === "waiver" ? "waiver" : "free agent" });
        }
      }
    }
  }
  const best = [...out].sort((a, b) => b.started - a.started).slice(0, 20);
  const byOwner = new Map<string, { ownerId: string; adds: number; started: number; weeks: number }>();
  for (const p of out) {
    const b = byOwner.get(p.ownerId) ?? { ownerId: p.ownerId, adds: 0, started: 0, weeks: 0 };
    b.adds++;
    b.started += p.started;
    b.weeks += p.weeksStarted;
    byOwner.set(p.ownerId, b);
  }
  const leaders = [...byOwner.values()].map((b) => ({ ...b, started: r1(b.started) })).sort((a, b) => b.started - a.started);
  return { best, leaders, count: out.length, all: out };
}
