// Roster stock (lineup strength week by week, with no hindsight) and historical comps for the current
// season's teams. Built at build time from data/snapshot.json.
import { getModel, manager, season as seasonView } from "./league";
import { pLabel, playerInfo, rawSnapshot, rosterWeeks, type RW } from "./analytics";

/* eslint-disable @typescript-eslint/no-explicit-any */

const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const sd = (xs: number[]) => {
  const m = mean(xs);
  return xs.length ? Math.sqrt(mean(xs.map((x) => (x - m) ** 2))) : 0;
};
const r1 = (n: number) => Math.round(n * 10) / 10;

/* ---------- lineup strength ---------- */

// Same flex rules and greedy order as optimal() in lib/analytics.ts.
const FLEX: Record<string, string[]> = {
  FLEX: ["RB", "WR", "TE"],
  SUPER_FLEX: ["QB", "RB", "WR", "TE"],
  REC_FLEX: ["WR", "TE"],
  WRRB_FLEX: ["RB", "WR"],
};

function bestLineup(players: string[], value: (pid: string) => number, slots: string[]) {
  const pool = players.map((p) => ({ p, pos: playerInfo(p).pos, v: value(p) })).sort((a, b) => b.v - a.v);
  const used = new Set<string>();
  let total = 0;
  const take = (ok: (pos: string) => boolean) => {
    const c = pool.find((x) => !used.has(x.p) && ok(x.pos));
    if (c) {
      used.add(c.p);
      total += c.v;
    }
  };
  const live = slots.filter((s) => !["BN", "IR", "TAXI"].includes(s));
  for (const s of live.filter((x) => !FLEX[x])) take((pos) => pos === s);
  for (const s of live.filter((x) => FLEX[x])) take((pos) => FLEX[s].includes(pos));
  return total;
}

/** Points each player scored on a league roster, by season and week, keeping only weeks above 0. */
function scoredWeeks(rws: RW[]) {
  const idx = new Map<number, Map<string, Map<number, number>>>();
  for (const rw of rws) {
    let s = idx.get(rw.season);
    if (!s) idx.set(rw.season, (s = new Map()));
    for (const [pid, pts] of Object.entries(rw.pp)) {
      if (!(pts > 0)) continue;
      let p = s.get(pid);
      if (!p) s.set(pid, (p = new Map()));
      p.set(rw.week, pts);
    }
  }
  return idx;
}

function ppg(weeks: Map<number, number> | undefined, before = Infinity) {
  let sum = 0, n = 0;
  for (const [w, pts] of weeks ?? []) {
    if (w >= before) continue;
    sum += pts;
    n++;
  }
  return n ? sum / n : null;
}

/**
 * Lineup strength for every roster-week, keyed `${season}|${week}|${rosterId}`. Week w only ever reads
 * weeks before w of the same season (or the whole previous season), never week w itself.
 */
export function strengths(rws: RW[]): Map<string, number> {
  const idx = scoredWeeks(rws);
  const out = new Map<string, number>();
  for (const rw of rws) {
    const value = (pid: string) => ppg(idx.get(rw.season)?.get(pid), rw.week) ?? ppg(idx.get(rw.season - 1)?.get(pid)) ?? 0;
    out.set(`${rw.season}|${rw.week}|${rw.rosterId}`, bestLineup(rw.players, value, seasonView(rw.season).rosterPositions));
  }
  return out;
}

let strengthCache: Map<string, number> | null = null;
const strengthOf = () => (strengthCache ??= strengths(rosterWeeks()));

export type StockMove = { week: number; kind: "trade" | "add" | "drop"; text: string };
export type StockPoint = { week: number; strength: number | null; actual: number; moves: StockMove[] };
export type StockTeam = { ownerId: string; teamName: string; name: string; color: string; rank: number; points: StockPoint[] };
export type StockJump = { ownerId: string; from: number; to: number; before: number; after: number; change: number; moves: StockMove[] };

/** A roster's completed moves by leg (the week a move takes effect). */
function movesByLeg(year: number) {
  const s = rawSnapshot().seasons.find((x: any) => Number(x.league.season) === year);
  const out = new Map<string, StockMove[]>(); // `${rosterId}|${week}`
  for (const [wk, list] of Object.entries<any[]>(s?.transactions ?? {})) {
    for (const t of list) {
      if (t.status !== "complete") continue;
      const rids = new Set<number>([...(t.roster_ids ?? []), ...Object.values<number>(t.adds ?? {}), ...Object.values<number>(t.drops ?? {})]);
      for (const rid of rids) {
        const came = Object.entries<number>(t.adds ?? {}).filter(([, r]) => r === rid).map(([p]) => pLabel(p));
        const went = Object.entries<number>(t.drops ?? {}).filter(([, r]) => r === rid).map(([p]) => pLabel(p));
        if (t.type !== "trade" && !came.length && !went.length) continue;
        const kind = t.type === "trade" ? "trade" : came.length ? "add" : "drop";
        const text =
          kind === "trade"
            ? `Trade: got ${came.join(", ") || "picks only"}; gave ${went.join(", ") || "picks only"}`
            : kind === "add"
              ? `Added ${came.join(", ")}${went.length ? `, dropped ${went.join(", ")}` : ""}`
              : `Dropped ${went.join(", ")}`;
        const k = `${rid}|${wk}`;
        out.set(k, [...(out.get(k) ?? []), { week: Number(wk), kind, text }]);
      }
    }
  }
  return out;
}

/** Weeks a team counts on the chart: every regular-season week, plus playoff weeks with a winners-bracket game. */
function playedWeeks(year: number, ownerId: string, playoffStart: number) {
  const weeks = new Set<number>();
  for (const g of getModel().games) {
    if (g.season !== year || (g.a.ownerId !== ownerId && g.b.ownerId !== ownerId)) continue;
    if (g.week < playoffStart || g.kind === "playoff") weeks.add(g.week);
  }
  return weeks;
}

export function rosterStock(year: number) {
  const sv = seasonView(year);
  const str = strengthOf();
  const legs = movesByLeg(year);
  const rws = rosterWeeks().filter((r) => r.season === year);
  // The first season on record has nothing earlier to value players with in its first week.
  const blind = year === Math.min(...getModel().seasons.map((x) => x.year)) ? Math.min(...rws.map((r) => r.week)) : null;
  const teams: StockTeam[] = sv.teams.map((t) => {
    const played = playedWeeks(year, t.ownerId, sv.playoffStart);
    const mine = rws.filter((r) => r.rosterId === t.rosterId && played.has(r.week)).sort((a, b) => a.week - b.week);
    let prev = 0;
    const points = mine.map((r) => {
      const moves: StockMove[] = [];
      for (let w = prev + 1; w <= r.week; w++) moves.push(...(legs.get(`${t.rosterId}|${w}`) ?? []));
      prev = r.week;
      const strength = r.week === blind ? null : r1(str.get(`${year}|${r.week}|${r.rosterId}`) ?? 0);
      return { week: r.week, strength, actual: r1(r.points), moves };
    });
    const m = manager(t.ownerId);
    return { ownerId: t.ownerId, teamName: t.teamName, name: m.name, color: m.color, rank: t.rank, points };
  });
  const jumps: StockJump[] = teams.flatMap((t) => {
    const pts = t.points.filter((p): p is StockPoint & { strength: number } => p.strength != null);
    return pts.slice(1).map((p, i) => {
      const before = pts[i];
      return { ownerId: t.ownerId, from: before.week, to: p.week, before: before.strength, after: p.strength, change: r1(p.strength - before.strength), moves: p.moves };
    });
  });
  const change = teams
    .map((t) => {
      const pts = t.points.filter((p) => p.strength != null);
      const first = pts[0];
      const last = pts[pts.length - 1];
      return {
        ownerId: t.ownerId,
        teamName: t.teamName,
        firstWeek: first.week,
        first: first.strength!,
        lastWeek: last.week,
        last: last.strength!,
        change: r1(last.strength! - first.strength!),
      };
    })
    .sort((a, b) => b.change - a.change);
  const vals = teams.flatMap((t) => t.points.flatMap((p) => (p.strength == null ? [p.actual] : [p.strength, p.actual])));
  return {
    teams,
    weeks: [...new Set(rws.map((r) => r.week))].sort((a, b) => a - b),
    playoffStart: sv.playoffStart,
    blind,
    yMin: Math.floor(Math.min(...vals) / 20) * 20,
    yMax: Math.ceil(Math.max(...vals) / 20) * 20,
    rises: [...jumps].sort((a, b) => b.change - a.change).filter((j) => j.change > 0).slice(0, 10),
    falls: [...jumps].sort((a, b) => a.change - b.change).filter((j) => j.change < 0).slice(0, 10),
    change,
  };
}

/* ---------- historical comps ---------- */

export const COMP_COUNT = 3;
export const OUTLOOK_COUNT = 10;
export const FORM_WEEKS = 4;
export const matchScore = (distance: number) => Math.max(0, Math.round(100 - 25 * distance));

export type Profile = {
  season: number;
  ownerId: string;
  teamName: string;
  allPlay: number;
  winRate: number;
  ppw: number;
  ppwZ: number;
  swing: number;
  swingZ: number;
  form: number;
  formZ: number;
  rank: number;
  finish: number | null;
  madePlayoffs: boolean;
};

export const FEATURES: { key: "allPlay" | "winRate" | "ppwZ" | "swingZ" | "formZ" | "rank"; label: string }[] = [
  { key: "allPlay", label: "All-play win rate" },
  { key: "winRate", label: "Win rate" },
  { key: "ppwZ", label: "Points per week (z)" },
  { key: "swingZ", label: "Weekly swings (z)" },
  { key: "formZ", label: "Form, last 4 weeks (z)" },
  { key: "rank", label: "Regular-season rank" },
];

const zWithin = (xs: number[]) => {
  const m = mean(xs), s = sd(xs);
  return xs.map((x) => (s ? (x - m) / s : 0));
};

let profileCache: Profile[] | null = null;
export function profiles(): Profile[] {
  if (profileCache) return profileCache;
  const out: Profile[] = [];
  for (const sv of getModel().seasons) {
    const formWeeks = new Set(Array.from({ length: FORM_WEEKS }, (_, i) => sv.playoffStart - 1 - i));
    const form = sv.teams.map((t) => mean(rosterWeeks().filter((r) => r.season === sv.year && r.rosterId === t.rosterId && formWeeks.has(r.week)).map((r) => r.points)));
    const ppwZ = zWithin(sv.teams.map((t) => t.weeklyAvg));
    const swingZ = zWithin(sv.teams.map((t) => t.weeklyStdev));
    const formZ = zWithin(form);
    sv.teams.forEach((t, i) => {
      const games = t.wins + t.losses + t.ties;
      out.push({
        season: sv.year,
        ownerId: t.ownerId,
        teamName: t.teamName,
        allPlay: t.allPlayGames ? t.allPlayWins / t.allPlayGames : 0,
        winRate: games ? (t.wins + t.ties / 2) / games : 0,
        ppw: t.weeklyAvg,
        ppwZ: ppwZ[i],
        swing: t.weeklyStdev,
        swingZ: swingZ[i],
        form: form[i],
        formZ: formZ[i],
        rank: t.rank,
        finish: sv.complete ? t.finish : null,
        madePlayoffs: t.madePlayoffs,
      });
    });
  }
  return (profileCache = out);
}

/** Final place for the average: playoff finish 1 to 6, or regular-season rank (7 to 12) for teams that missed. */
export const place = (p: Profile) => p.finish ?? p.rank;

export type Comp = { p: Profile; distance: number; score: number };

export function comps() {
  const all = profiles();
  const current = getModel().current.year;
  // Standardize each feature across every team-season so each one weighs the same.
  const scale = FEATURES.map((f) => {
    const xs = all.map((p) => p[f.key]);
    return { m: mean(xs), s: sd(xs) || 1 };
  });
  const vec = (p: Profile) => FEATURES.map((f, i) => (p[f.key] - scale[i].m) / scale[i].s);
  const past = all.filter((p) => p.season < current && p.season >= current - 4);
  return all
    .filter((p) => p.season === current)
    .sort((a, b) => a.rank - b.rank)
    .map((me) => {
      const v = vec(me);
      const near: Comp[] = past
        .map((p) => {
          const distance = Math.sqrt(vec(p).reduce((a, x, i) => a + (x - v[i]) ** 2, 0));
          return { p, distance, score: matchScore(distance) };
        })
        .sort((a, b) => a.distance - b.distance)
        .slice(0, OUTLOOK_COUNT);
      return {
        me,
        top: near.slice(0, COMP_COUNT),
        outlook: {
          title: near.filter((c) => c.p.finish === 1).length / near.length,
          final: near.filter((c) => c.p.finish != null && c.p.finish <= 2).length / near.length,
          avgFinish: mean(near.map((c) => place(c.p))),
        },
      };
    });
}

export function pastCounts() {
  const current = getModel().current.year;
  const past = profiles().filter((p) => p.season < current && p.season >= current - 4);
  return { teamSeasons: past.length, champions: past.filter((p) => p.finish === 1).length, total: profiles().length, from: current - 4, to: current - 1 };
}
