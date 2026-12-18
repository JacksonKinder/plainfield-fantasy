// Matchup DNA: where each manager's points come from, position by position, and how those
// position groups swing head-to-head meetings. Built at build time from slot-aligned starters.
import { getModel, isFinalWeek, isLeagueGame } from "./league";
import { rawSnapshot, playerInfo } from "./analytics";

/* eslint-disable @typescript-eslint/no-explicit-any */

export const GROUPS = ["QB", "RB", "WR", "TE", "FLEX", "K", "DEF"] as const;
export type Group = (typeof GROUPS)[number];

const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const r1 = (n: number) => Math.round(n * 10) / 10;

type TeamWeek = { season: number; week: number; rosterId: number; ownerId: string; g: Record<Group, number>; flexPos: string[] };

let twCache: Map<string, TeamWeek> | null = null;
/** Starting points by position group for every team-week, keyed `${season}|${week}|${rosterId}`. */
function teamWeeks(): Map<string, TeamWeek> {
  if (twCache) return twCache;
  const out = new Map<string, TeamWeek>();
  for (const s of rawSnapshot().seasons) {
    const season = Number(s.league.season);
    const slots: string[] = s.league.roster_positions;
    const ownerOf: Record<number, string> = Object.fromEntries(s.rosters.map((r: any) => [r.roster_id, r.owner_id ?? `unowned-${r.roster_id}`]));
    for (const [wk, list] of Object.entries<any[]>(s.matchups)) {
      if (!list.some((m) => m.matchup_id != null && m.points > 0) || !isFinalWeek(season, Number(wk))) continue;
      for (const m of list) {
        const g = Object.fromEntries(GROUPS.map((x) => [x, 0])) as Record<Group, number>;
        const flexPos: string[] = [];
        (m.starters ?? []).forEach((pid: string, i: number) => {
          const slot = slots[i];
          const pts = m.starters_points?.[i] ?? m.players_points?.[pid] ?? 0;
          if (slot === "FLEX" || slot === "SUPER_FLEX" || slot === "REC_FLEX" || slot === "WRRB_FLEX") {
            g.FLEX += pts;
            if (pid && pid !== "0") flexPos.push(playerInfo(pid).pos);
          } else if ((GROUPS as readonly string[]).includes(slot)) g[slot as Group] += pts;
        });
        out.set(`${season}|${wk}|${m.roster_id}`, { season, week: Number(wk), rosterId: m.roster_id, ownerId: ownerOf[m.roster_id], g, flexPos });
      }
    }
  }
  return (twCache = out);
}

export type DnaRow = { ownerId: string; weeks: number; edge: Record<Group, number | null>; total: number };
export type PairDna = {
  a: string;
  b: string;
  meetings: number;
  aWins: number;
  bWins: number;
  avg: Record<Group, { a: number; b: number } | null>; // average points per meeting
  won: Record<Group, { a: number; b: number }>; // meetings each side won that position
  decided: Record<Group, number>; // meetings whose biggest swing toward the winner came from this position
};

let cache: { rows: DnaRow[]; pairs: PairDna[]; leagueAvg: Record<number, Record<Group, number | null>> } | null = null;
export function matchupDna() {
  if (cache) return cache;
  const m = getModel();
  const tw = teamWeeks();
  const games = m.games.filter((g) => isLeagueGame(g) && (g.a.points > 0 || g.b.points > 0));
  const hasDef = (season: number) => m.seasons.find((s) => s.year === season)?.rosterPositions.includes("DEF") ?? false;

  // League average per group per season, over every team that played a league game that week.
  const sums = new Map<number, { n: number; g: Record<Group, number> }>();
  const played: TeamWeek[] = [];
  for (const g of games) {
    for (const side of [g.a, g.b]) {
      const t = tw.get(`${g.season}|${g.week}|${side.rosterId}`);
      if (!t) continue;
      played.push(t);
      const cur = sums.get(g.season) ?? { n: 0, g: Object.fromEntries(GROUPS.map((x) => [x, 0])) as Record<Group, number> };
      cur.n++;
      for (const x of GROUPS) cur.g[x] += t.g[x];
      sums.set(g.season, cur);
    }
  }
  const leagueAvg: Record<number, Record<Group, number | null>> = {};
  for (const [season, v] of sums) leagueAvg[season] = Object.fromEntries(GROUPS.map((x) => [x, x === "DEF" && !hasDef(season) ? null : v.g[x] / v.n])) as Record<Group, number | null>;

  // Each manager's edge: their points in a group minus that season's league average, averaged over their games.
  const byOwner = new Map<string, TeamWeek[]>();
  for (const t of played) byOwner.set(t.ownerId, [...(byOwner.get(t.ownerId) ?? []), t]);
  const rows: DnaRow[] = [...byOwner]
    .map(([ownerId, list]) => {
      const edge = Object.fromEntries(
        GROUPS.map((x) => {
          const diffs = list.filter((t) => leagueAvg[t.season][x] != null).map((t) => t.g[x] - (leagueAvg[t.season][x] as number));
          return [x, diffs.length ? r1(mean(diffs)) : null];
        }),
      ) as Record<Group, number | null>;
      // Total per game: every group's edge that week added up (DEF only in seasons with a DEF slot), then averaged,
      // so a group that only existed in some seasons is weighted by the games it was played in.
      const total = r1(
        mean(list.map((t) => GROUPS.reduce((a, x) => (leagueAvg[t.season][x] == null ? a : a + t.g[x] - (leagueAvg[t.season][x] as number)), 0))),
      );
      return { ownerId, weeks: list.length, edge, total };
    })
    .sort((a, b) => b.total - a.total);

  // Pairs: every meeting, position by position.
  const pairMap = new Map<string, PairDna>();
  for (const g of games) {
    const [lo, hi] = g.a.ownerId < g.b.ownerId ? [g.a, g.b] : [g.b, g.a];
    const A = tw.get(`${g.season}|${g.week}|${lo.rosterId}`);
    const B = tw.get(`${g.season}|${g.week}|${hi.rosterId}`);
    if (!A || !B) continue;
    const k = `${lo.ownerId}|${hi.ownerId}`;
    const p =
      pairMap.get(k) ??
      ({
        a: lo.ownerId,
        b: hi.ownerId,
        meetings: 0,
        aWins: 0,
        bWins: 0,
        avg: Object.fromEntries(GROUPS.map((x) => [x, { a: 0, b: 0, n: 0 }])) as any,
        won: Object.fromEntries(GROUPS.map((x) => [x, { a: 0, b: 0 }])) as any,
        decided: Object.fromEntries(GROUPS.map((x) => [x, 0])) as any,
      } as PairDna);
    p.meetings++;
    const aWon = lo.points > hi.points;
    const bWon = hi.points > lo.points;
    if (aWon) p.aWins++;
    if (bWon) p.bWins++;
    let best: Group | null = null;
    let bestSwing = -Infinity;
    for (const x of GROUPS) {
      if (x === "DEF" && !hasDef(g.season)) continue;
      const cell = (p.avg as any)[x];
      cell.a += A.g[x];
      cell.b += B.g[x];
      cell.n++;
      if (A.g[x] > B.g[x]) p.won[x].a++;
      else if (B.g[x] > A.g[x]) p.won[x].b++;
      const swing = aWon ? A.g[x] - B.g[x] : bWon ? B.g[x] - A.g[x] : 0;
      if ((aWon || bWon) && swing > bestSwing) {
        bestSwing = swing;
        best = x;
      }
    }
    if (best) p.decided[best]++;
    pairMap.set(k, p);
  }
  const pairs = [...pairMap.values()].map((p) => ({
    ...p,
    avg: Object.fromEntries(
      GROUPS.map((x) => {
        const c = (p.avg as any)[x];
        return [x, c.n ? { a: r1(c.a / c.n), b: r1(c.b / c.n) } : null];
      }),
    ) as PairDna["avg"],
  }));
  return (cache = { rows, pairs, leagueAvg });
}

/** Which positions filled FLEX slots, per season, as shares. */
export function flexMix() {
  const out: Record<number, Record<string, number>> = {};
  for (const t of teamWeeks().values()) {
    const cur = (out[t.season] ??= {});
    for (const p of t.flexPos) cur[p] = (cur[p] ?? 0) + 1;
  }
  for (const y of Object.keys(out)) {
    const tot = Object.values(out[Number(y)]).reduce((a, b) => a + b, 0);
    for (const p of Object.keys(out[Number(y)])) out[Number(y)][p] = out[Number(y)][p] / (tot || 1);
  }
  return out;
}
