// Value analytics: wins above replacement (WAR) and start/sit hit rate. Regular season only.
// Everything here runs at build time from data/snapshot.json. Terms are defined in lib/meta/value.ts.
import { getModel, season as seasonView } from "./league";
import { playerInfo, rawSnapshot } from "./analytics";
import { FLEX, fits, liveSlots } from "../components/LabCore";

/* eslint-disable @typescript-eslint/no-explicit-any */
const r2 = (n: number) => Math.round(n * 100) / 100;
const POSITIONS = ["QB", "RB", "WR", "TE", "K", "DEF"];
const TEAMS = 12;
/** Close calls: season-to-date averages within this many points, each player with at least CLOSE_GAMES earlier games. */
export const CLOSE_GAP = 3;
export const CLOSE_GAMES = 2;

/* ---------- slot-aligned regular-season team-weeks ---------- */
type TeamWeek = {
  week: number;
  rosterId: number;
  ownerId: string;
  points: number;
  starters: string[]; // one player id per lineup slot, "" when the slot was empty
  players: string[]; // whole roster, bench included
  pp: Record<string, number>;
};
type SeasonData = {
  year: number;
  slots: string[];
  weeks: number[];
  teamWeeks: TeamWeek[];
  scores: Map<number, number[]>; // week -> every team's score in a regular-season game that week
  pts: Map<string, number>; // `${week}|${pid}` -> points, from whichever league roster had him
};

const dataCache = new Map<number, SeasonData>();
function seasonData(year: number): SeasonData {
  const hit = dataCache.get(year);
  if (hit) return hit;
  const s = rawSnapshot().seasons.find((x: any) => Number(x.league.season) === year);
  const view = seasonView(year);
  const ownerOf = new Map(view.teams.map((t) => [t.rosterId, t.ownerId]));
  const regular = new Set<string>();
  for (const g of getModel().games)
    if (g.season === year && g.kind === "regular") for (const side of [g.a, g.b]) regular.add(`${g.week}|${side.rosterId}`);
  const teamWeeks: TeamWeek[] = [];
  const scores = new Map<number, number[]>();
  const pts = new Map<string, number>();
  for (const [wk, list] of Object.entries<any[]>(s.matchups)) {
    const week = Number(wk);
    for (const m of list) for (const [pid, p] of Object.entries<number>(m.players_points ?? {})) pts.set(`${week}|${pid}`, p);
    for (const m of list) {
      if (!regular.has(`${week}|${m.roster_id}`)) continue;
      const points = r2(m.points ?? 0);
      teamWeeks.push({
        week,
        rosterId: m.roster_id,
        ownerId: ownerOf.get(m.roster_id) ?? `unowned-${m.roster_id}`,
        points,
        starters: (m.starters ?? []).map((x: string) => (x && x !== "0" ? x : "")),
        players: m.players ?? [],
        pp: m.players_points ?? {},
      });
      scores.set(week, [...(scores.get(week) ?? []), points]);
    }
  }
  const out: SeasonData = {
    year,
    slots: liveSlots(view.rosterPositions),
    weeks: [...scores.keys()].sort((a, b) => a - b),
    teamWeeks,
    scores,
    pts,
  };
  dataCache.set(year, out);
  return out;
}

/** A starter's position for replacement purposes: his listed position, or the slot he filled when that position is unusual (an FB in an RB slot). */
function startedPos(pid: string, slot: string): string | null {
  const p = playerInfo(pid).pos;
  if (POSITIONS.includes(p)) return p;
  return FLEX[slot] ? null : slot;
}

/* ---------- wins above replacement ---------- */
export type Replacement = { pos: string; rank: number; flexShare: number; score: number; shortWeeks: number }; // shortWeeks: players ranked
export const MIN_REPL_GAMES = 4;
export type WarRow = { pid: string; name: string; pos: string; managers: string[]; starts: number; points: number; war: number; perStart: number };
export type WarManager = { ownerId: string; war: number; starts: number };
export type WarSeason = { year: number; replacement: Replacement[]; players: WarRow[]; managers: WarManager[]; teamWeeks: number; flexSlots: number };

function replacement(d: SeasonData): Replacement[] {
  const flexSlots = d.slots.filter((s) => FLEX[s]).length;
  const flexStarts = new Map<string, number>();
  let flexTotal = 0;
  for (const tw of d.teamWeeks)
    d.slots.forEach((slot, i) => {
      const pid = tw.starters[i];
      if (!FLEX[slot] || !pid) return;
      const pos = startedPos(pid, slot);
      if (!pos) return;
      flexStarts.set(pos, (flexStarts.get(pos) ?? 0) + 1);
      flexTotal++;
    });
  const out: Replacement[] = [];
  for (const pos of POSITIONS) {
    const dedicated = d.slots.filter((s) => s === pos).length;
    const flexShare = flexTotal ? (flexStarts.get(pos) ?? 0) / flexTotal : 0;
    if (!dedicated && !flexShare) continue;
    const rank = TEAMS * dedicated + Math.round(flexShare * TEAMS * flexSlots) + 1;
    // Each player's average over his nonzero weeks on league rosters (a zero is almost always a bye or an injury),
    // for players with at least MIN_REPL_GAMES such weeks. Replacement is the R-th best of those averages.
    const byPlayer = new Map<string, number[]>();
    const regularWeeks = new Set(d.weeks);
    for (const [key, p] of d.pts) {
      const [wk, pid] = key.split("|");
      if (!regularWeeks.has(Number(wk))) continue; // regular season only
      if (p !== 0 && playerInfo(pid).pos === pos) byPlayer.set(pid, [...(byPlayer.get(pid) ?? []), p]);
    }
    const avgs = [...byPlayer.values()]
      .filter((xs) => xs.length >= MIN_REPL_GAMES)
      .map((xs) => xs.reduce((a, b) => a + b, 0) / xs.length)
      .sort((a, b) => b - a);
    out.push({ pos, rank, flexShare, score: r2(avgs[rank - 1] ?? avgs[avgs.length - 1] ?? 0), shortWeeks: avgs.length });
  }
  return out;
}

/** Share of the other teams' scores that a score beats, ties counting half. */
function winRate(score: number, others: number[]) {
  return others.reduce((a, o) => a + (score > o ? 1 : score === o ? 0.5 : 0), 0) / others.length;
}

const warCache = new Map<number, WarSeason>();
export function warSeason(year: number): WarSeason {
  const hit = warCache.get(year);
  if (hit) return hit;
  const d = seasonData(year);
  const repl = replacement(d);
  const replOf = new Map(repl.map((r) => [r.pos, r.score]));
  const rows = new Map<string, Omit<WarRow, "perStart"> & { mgr: Set<string> }>();
  const mgrs = new Map<string, WarManager>();
  for (const tw of d.teamWeeks) {
    const all = d.scores.get(tw.week) ?? [];
    const others = [...all];
    others.splice(others.indexOf(tw.points), 1);
    const base = winRate(tw.points, others);
    d.slots.forEach((slot, i) => {
      const pid = tw.starters[i];
      if (!pid) return;
      const pos = startedPos(pid, slot);
      const r = pos == null ? undefined : replOf.get(pos);
      if (r == null) return;
      const p = tw.pp[pid] ?? 0;
      const war = base - winRate(r2(tw.points - p + r), others);
      const row = rows.get(pid) ?? { pid, name: playerInfo(pid).name, pos: playerInfo(pid).pos, managers: [], mgr: new Set<string>(), starts: 0, points: 0, war: 0 };
      if (!row.mgr.has(tw.ownerId)) {
        row.mgr.add(tw.ownerId);
        row.managers.push(tw.ownerId);
      }
      row.starts++;
      row.points += p;
      row.war += war;
      rows.set(pid, row);
      const m = mgrs.get(tw.ownerId) ?? { ownerId: tw.ownerId, war: 0, starts: 0 };
      m.war += war;
      m.starts++;
      mgrs.set(tw.ownerId, m);
    });
  }
  const players = [...rows.values()]
    .map(({ mgr: _mgr, ...r }) => ({ ...r, points: r2(r.points), war: r.war, perStart: r.war / r.starts }))
    .sort((a, b) => b.war - a.war || b.points - a.points);
  const out: WarSeason = {
    year,
    replacement: repl,
    players,
    managers: [...mgrs.values()].sort((a, b) => b.war - a.war),
    teamWeeks: d.teamWeeks.length,
    flexSlots: d.slots.filter((s) => FLEX[s]).length,
  };
  warCache.set(year, out);
  return out;
}

export type WarCareer = { pid: string; name: string; pos: string; seasons: number[]; starts: number; points: number; war: number; perStart: number };
export function warAllTime(): { careers: WarCareer[]; bestSeasons: (WarRow & { year: number })[] } {
  const careers = new Map<string, WarCareer>();
  const bestSeasons: (WarRow & { year: number })[] = [];
  for (const s of getModel().seasons) {
    for (const r of warSeason(s.year).players) {
      bestSeasons.push({ ...r, year: s.year });
      const c = careers.get(r.pid) ?? { pid: r.pid, name: r.name, pos: r.pos, seasons: [], starts: 0, points: 0, war: 0, perStart: 0 };
      c.seasons.push(s.year);
      c.starts += r.starts;
      c.points = r2(c.points + r.points);
      c.war += r.war;
      careers.set(r.pid, c);
    }
  }
  return {
    careers: [...careers.values()].map((c) => ({ ...c, perStart: c.war / c.starts })).sort((a, b) => b.war - a.war),
    bestSeasons: bestSeasons.sort((a, b) => b.war - a.war),
  };
}

/* ---------- start/sit hit rate ---------- */
export type SitPlayer = { pid: string; name: string; pos: string; pts: number; avg: number | null };
export type Decision = { week: number; ownerId: string; slot: string; starter: SitPlayer; benched: SitPlayer; hit: boolean; close: boolean; gap: number };
export type SitManager = { ownerId: string; decisions: number; hits: number; rate: number; closeDecisions: number; closeHits: number; closeRate: number | null };
export type StartSit = {
  year: number;
  managers: SitManager[];
  league: { decisions: number; hits: number; rate: number; closeDecisions: number; closeHits: number; closeRate: number | null };
  worstMisses: Decision[];
  bestCloseCalls: Decision[];
};

const sitCache = new Map<number, StartSit>();
export function startSit(year: number): StartSit {
  const hit = sitCache.get(year);
  if (hit) return hit;
  const d = seasonData(year);
  // Season-to-date average before a week, over earlier weeks with a nonzero score on any league roster.
  const avgBefore = (pid: string, week: number): number | null => {
    let n = 0;
    let sum = 0;
    for (let w = 1; w < week; w++) {
      const p = d.pts.get(`${w}|${pid}`);
      if (p == null || p === 0) continue;
      n++;
      sum += p;
    }
    return n >= CLOSE_GAMES ? sum / n : null;
  };
  const sp = (pid: string, pts: number, week: number): SitPlayer => ({ pid, name: playerInfo(pid).name, pos: playerInfo(pid).pos, pts, avg: avgBefore(pid, week) });
  const decisions: Decision[] = [];
  for (const tw of d.teamWeeks) {
    const started = new Set(tw.starters.filter(Boolean));
    const bench = [...new Set(tw.players)].filter((pid) => !started.has(pid) && (tw.pp[pid] ?? 0) > 0);
    d.slots.forEach((slot, i) => {
      const pid = tw.starters[i];
      if (!pid) return;
      for (const b of bench) {
        if (!fits(slot, playerInfo(b).pos)) continue;
        const starter = sp(pid, tw.pp[pid] ?? 0, tw.week);
        const benched = sp(b, tw.pp[b], tw.week);
        const close = starter.avg != null && benched.avg != null && Math.abs(starter.avg - benched.avg) <= CLOSE_GAP;
        decisions.push({ week: tw.week, ownerId: tw.ownerId, slot, starter, benched, hit: starter.pts >= benched.pts, close, gap: r2(starter.pts - benched.pts) });
      }
    });
  }
  const tally = (list: Decision[]) => {
    const hits = list.filter((x) => x.hit).length;
    const closeList = list.filter((x) => x.close);
    const closeHits = closeList.filter((x) => x.hit).length;
    return {
      decisions: list.length,
      hits,
      rate: list.length ? hits / list.length : 0,
      closeDecisions: closeList.length,
      closeHits,
      closeRate: closeList.length ? closeHits / closeList.length : null,
    };
  };
  const owners = [...new Set(d.teamWeeks.map((t) => t.ownerId))];
  const managers = owners.map((ownerId) => ({ ownerId, ...tally(decisions.filter((x) => x.ownerId === ownerId)) })).sort((a, b) => b.rate - a.rate);
  // One row per benched player-week in the misses (his worst eligible starter), and one per starter-week in the close calls.
  const once = (list: Decision[], key: (x: Decision) => string) => {
    const seen = new Set<string>();
    return list.filter((x) => {
      const k = `${x.week}|${x.ownerId}|${key(x)}`;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  };
  const out: StartSit = {
    year,
    managers,
    league: tally(decisions),
    worstMisses: once(
      decisions.filter((x) => !x.hit).sort((a, b) => a.gap - b.gap),
      (x) => x.benched.pid,
    ).slice(0, 10),
    bestCloseCalls: once(
      decisions.filter((x) => x.close && x.hit).sort((a, b) => b.gap - a.gap),
      (x) => x.starter.pid,
    ).slice(0, 10),
  };
  sitCache.set(year, out);
  return out;
}
