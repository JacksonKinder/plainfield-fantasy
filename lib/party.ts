// Party modes: the all-time tournament and the hindsight re-draft. Built at build time from the snapshot.
import { getModel, manager, season as seasonView } from "./league";
import { rawSnapshot, playerInfo } from "./analytics";
import { inflation } from "./insights";
import { simulate, type Entrant, type SimGame } from "./party-sim";

/* eslint-disable @typescript-eslint/no-explicit-any */

const r1 = (n: number) => Math.round(n * 10) / 10;
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

/* ---------- all-time tournament ---------- */
export const OFFICIAL_SEED = 1;
export const ODDS_SIMS = 10000;

let entrantCache: Entrant[] | null = null;
/** Every team-season, with its regular-season weekly scores adjusted for that season's scoring level. */
export function entrants(): Entrant[] {
  if (entrantCache) return entrantCache;
  const m = getModel();
  const era = inflation();
  const seasonMean = new Map(era.seasons.map((s) => [s.year, s.mean]));
  const list: Omit<Entrant, "seed">[] = [];
  for (const s of m.seasons) {
    const sm = seasonMean.get(s.year);
    if (!sm) continue;
    for (const t of s.teams) {
      const mine = m.games
        .filter((g) => g.season === s.year && g.kind === "regular" && (g.a.rosterId === t.rosterId || g.b.rosterId === t.rosterId))
        .map((g) => ({ week: g.week, pts: g.a.rosterId === t.rosterId ? g.a.points : g.b.points }))
        .filter((x) => x.pts > 0)
        .sort((a, b) => a.week - b.week);
      if (!mine.length) continue;
      const scores = mine.map((x) => r1((x.pts / sm) * era.allTimeMean));
      list.push({
        key: `${s.year}-${t.ownerId}`,
        year: s.year,
        ownerId: t.ownerId,
        name: manager(t.ownerId).name,
        team: t.teamName,
        color: manager(t.ownerId).color,
        avg: r1(mean(scores)),
        champ: s.complete && s.champion === t.ownerId,
        scores,
        weeks: mine.map((x) => x.week),
      });
    }
  }
  list.sort((a, b) => b.avg - a.avg || a.year - b.year);
  return (entrantCache = list.map((e, i) => ({ ...e, seed: i + 1 })));
}

export function bySeed(list: Entrant[] = entrants()): Record<number, Entrant> {
  return Object.fromEntries(list.map((e) => [e.seed, e]));
}

export function officialRun(): SimGame[] {
  return simulate(bySeed(), OFFICIAL_SEED);
}

export type OddsRow = { key: string; seed: number; final4: number; title: number };
export type ManagerOdds = { ownerId: string; title: number; entries: number; best: string };

let oddsCache: { rows: OddsRow[]; managers: ManagerOdds[] } | null = null;
/** Title and Final Four chances from many seeded runs of the bracket. */
export function tournamentOdds() {
  if (oddsCache) return oddsCache;
  const list = entrants();
  const seeds = bySeed(list);
  const f4 = new Map<number, number>();
  const won = new Map<number, number>();
  for (let i = 0; i < ODDS_SIMS; i++) {
    const games = simulate(seeds, 1000 + i);
    for (const g of games) {
      if (g.round === 4) for (const s of [g.a, g.b]) if (s != null) f4.set(s, (f4.get(s) ?? 0) + 1);
      if (g.round === 5) won.set(g.winner, (won.get(g.winner) ?? 0) + 1);
    }
  }
  const rows: OddsRow[] = list
    .map((e) => ({ key: e.key, seed: e.seed, final4: (f4.get(e.seed) ?? 0) / ODDS_SIMS, title: (won.get(e.seed) ?? 0) / ODDS_SIMS }))
    .sort((a, b) => b.title - a.title || a.seed - b.seed);
  const byOwner = new Map<string, ManagerOdds>();
  for (const r of rows) {
    const e = seeds[r.seed];
    const cur = byOwner.get(e.ownerId) ?? { ownerId: e.ownerId, title: 0, entries: 0, best: e.key };
    cur.title += r.title;
    cur.entries++;
    byOwner.set(e.ownerId, cur);
  }
  const managers = [...byOwner.values()].sort((a, b) => b.title - a.title);
  return (oddsCache = { rows, managers });
}

/* ---------- hindsight re-draft ---------- */
export type RedraftPick = {
  pick: number;
  round: number;
  rosterId: number;
  ownerId: string;
  pid: string;
  name: string;
  pos: string;
  keeper: boolean;
  points: number; // regular-season points while on a league roster
  value: number; // points above replacement at his position
  hindsight: number; // rank of value among the 180 drafted players
  delta: number; // real pick minus hindsight rank: positive = he lasted longer than he should have
};
export type RedraftTeam = { ownerId: string; realValue: number; redraftValue: number; picks: { pick: number; round: number; pid: string; name: string; pos: string; value: number }[] };
export type Replacement = { pos: string; rank: number; points: number; flexShare: number | null };

const CAPS: Record<string, number> = { QB: 2, TE: 2, K: 1, DEF: 1 };

export function redraftYears(): number[] {
  return rawSnapshot()
    .seasons.filter((s: any) => s.drafts.some((d: any) => d.picks.length > 0))
    .map((s: any) => Number(s.league.season))
    .sort((a: number, b: number) => a - b);
}

const redraftCache = new Map<number, ReturnType<typeof buildRedraft>>();
export function redraft(year: number) {
  if (!redraftCache.has(year)) redraftCache.set(year, buildRedraft(year));
  return redraftCache.get(year)!;
}

function buildRedraft(year: number) {
  const sv = seasonView(year);
  const raw = rawSnapshot().seasons.find((s: any) => Number(s.league.season) === year);
  const draft = raw.drafts.find((d: any) => d.picks.length > 0);
  const ownerOf: Record<number, string> = Object.fromEntries(raw.rosters.map((r: any) => [r.roster_id, r.owner_id ?? `unowned-${r.roster_id}`]));
  const slots: string[] = raw.league.roster_positions;

  // Points while on any league roster, regular season only, and who filled the FLEX slots.
  const pts = new Map<string, number>();
  const flexCount: Record<string, number> = {};
  let flexTotal = 0;
  for (const [wk, list] of Object.entries<any[]>(raw.matchups)) {
    const week = Number(wk);
    if (week >= sv.playoffStart) continue;
    if (!list.some((m) => m.matchup_id != null && m.points > 0)) continue;
    const seen = new Set<string>();
    for (const m of list) {
      for (const [pid, p] of Object.entries<number>(m.players_points ?? {})) {
        if (seen.has(pid)) continue;
        seen.add(pid);
        pts.set(pid, (pts.get(pid) ?? 0) + (p ?? 0));
      }
      (m.starters ?? []).forEach((pid: string, i: number) => {
        if (slots[i] !== "FLEX" || !pid || pid === "0") return;
        const pos = playerInfo(pid).pos;
        flexCount[pos] = (flexCount[pos] ?? 0) + 1;
        flexTotal++;
      });
    }
  }

  const dedicated: Record<string, number> = {};
  for (const s of slots) if (!["BN", "IR", "TAXI", "FLEX"].includes(s)) dedicated[s] = (dedicated[s] ?? 0) + 1;
  const flexSlots = slots.filter((s) => s === "FLEX").length;

  const base = draft.picks
    .slice()
    .sort((a: any, b: any) => a.pick_no - b.pick_no)
    .map((p: any) => {
      const pid = String(p.player_id);
      const info = playerInfo(pid);
      return {
        pick: p.pick_no as number,
        round: p.round as number,
        rosterId: p.roster_id as number,
        ownerId: ownerOf[p.roster_id],
        pid,
        name: info.name,
        pos: info.pos,
        keeper: !!p.is_keeper,
        points: r1(pts.get(pid) ?? 0),
      };
    });

  // Replacement level: the R-th best season total at each position among everyone who was on a league
  // roster that season (drafted or picked up), R = starters league-wide + 1.
  const totalsByPos = new Map<string, number[]>();
  for (const [pid, p] of pts) {
    const pos = playerInfo(pid).pos;
    totalsByPos.set(pos, [...(totalsByPos.get(pos) ?? []), p]);
  }
  const positions: string[] = [...new Set<string>(base.map((p: any) => p.pos as string))];
  const replacement: Replacement[] = positions.map((pos) => {
    const share = flexTotal && ["RB", "WR", "TE"].includes(pos) ? (flexCount[pos] ?? 0) / flexTotal : null;
    const rank = 12 * (dedicated[pos] ?? 0) + Math.round((share ?? 0) * 12 * flexSlots) + 1;
    const sorted = (totalsByPos.get(pos) ?? []).sort((a, b) => b - a);
    const points = sorted.length ? r1(sorted[Math.min(rank, sorted.length) - 1]) : 0;
    return { pos, rank, points, flexShare: share };
  });
  const repl = Object.fromEntries(replacement.map((r) => [r.pos, r.points]));

  const valued = base.map((p: any) => ({ ...p, value: r1(p.points - (repl[p.pos] ?? 0)) }));
  const order = [...valued].sort((a, b) => b.value - a.value || b.points - a.points || a.pick - b.pick);
  const rankOf = new Map(order.map((p, i) => [p.pid, i + 1]));
  const picks: RedraftPick[] = valued.map((p: any) => ({ ...p, hindsight: rankOf.get(p.pid)!, delta: p.pick - rankOf.get(p.pid)! }));

  // Re-drafted teams: the real snake order, everyone taking the best value left, with a few position caps.
  const left = [...order];
  const counts = new Map<number, Record<string, number>>();
  const redrafted = new Map<number, RedraftTeam["picks"]>();
  for (const p of picks) {
    const c = counts.get(p.rosterId) ?? {};
    const i = left.findIndex((x) => (c[x.pos] ?? 0) < (CAPS[x.pos] ?? 99));
    const take = left.splice(i >= 0 ? i : 0, 1)[0];
    c[take.pos] = (c[take.pos] ?? 0) + 1;
    counts.set(p.rosterId, c);
    redrafted.set(p.rosterId, [...(redrafted.get(p.rosterId) ?? []), { pick: p.pick, round: p.round, pid: take.pid, name: take.name, pos: take.pos, value: take.value }]);
  }
  const teams: RedraftTeam[] = [...redrafted.entries()]
    .map(([rid, list]) => ({
      ownerId: ownerOf[rid],
      realValue: r1(picks.filter((p) => p.rosterId === rid).reduce((a, p) => a + p.value, 0)),
      redraftValue: r1(list.reduce((a, p) => a + p.value, 0)),
      picks: list,
    }))
    .sort((a, b) => b.realValue - a.realValue);

  const steals = [...picks].sort((a, b) => b.delta - a.delta).slice(0, 10);
  const busts = [...picks].sort((a, b) => a.delta - b.delta).slice(0, 10);
  return { year, complete: sv.complete, picks, order: order.map((p) => p.pid), replacement, teams, steals, busts };
}
