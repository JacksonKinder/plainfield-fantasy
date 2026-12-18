// Phase 5 data: player histories, all-time lists, GOAT ranking, milestones, timeline, rivalry pair history.
import { getModel, manager } from "./league";
import { draftLab, eloRatings, pickups, playerInfo, rawSnapshot, rosterWeeks, trades } from "./analytics";
import { careers, seasonRecords } from "./stats";
import { rec } from "./format";

/* eslint-disable @typescript-eslint/no-explicit-any */
const r1 = (n: number) => Math.round(n * 10) / 10;

/* ---------- player index ---------- */
export type PlayerSeason = { year: number; pts: number; startedPts: number; owners: { ownerId: string; weeks: number; pts: number }[] };
export type PlayerSummary = {
  pid: string;
  name: string;
  pos: string;
  team: string;
  totalPts: number;
  startedPts: number;
  weeksStarted: number;
  weeksRostered: number;
  seasons: PlayerSeason[];
  best: { pts: number; season: number; week: number; ownerId: string } | null;
  owners: string[];
  drafted: { year: number; round: number; pick: number; ownerId: string }[];
  moves: { season: number; week: number; kind: string; ownerId: string }[];
};

let pCache: Map<string, PlayerSummary> | null = null;
export function playerIndex(): Map<string, PlayerSummary> {
  if (pCache) return pCache;
  const m = getModel();
  const map = new Map<string, PlayerSummary>();
  const playoffStart = Object.fromEntries(m.seasons.map((s) => [s.year, s.playoffStart]));
  const get = (pid: string) => {
    let p = map.get(pid);
    if (!p) {
      const i = playerInfo(pid);
      p = { pid, name: i.name, pos: i.pos, team: i.team, totalPts: 0, startedPts: 0, weeksStarted: 0, weeksRostered: 0, seasons: [], best: null, owners: [], drafted: [], moves: [] };
      map.set(pid, p);
    }
    return p;
  };
  for (const rw of rosterWeeks()) {
    for (const pid of rw.players) {
      const pts = rw.pp[pid] ?? 0;
      const started = rw.starters.includes(pid);
      const p = get(pid);
      p.totalPts += pts;
      p.weeksRostered++;
      if (started) {
        p.startedPts += pts;
        p.weeksStarted++;
        if (!p.best || pts > p.best.pts) p.best = { pts, season: rw.season, week: rw.week, ownerId: rw.ownerId };
      }
      let ps = p.seasons.find((x) => x.year === rw.season);
      if (!ps) p.seasons.push((ps = { year: rw.season, pts: 0, startedPts: 0, owners: [] }));
      const regular = rw.week < playoffStart[rw.season];
      if (regular) ps.pts += pts;
      if (started) ps.startedPts += pts;
      let o = ps.owners.find((x) => x.ownerId === rw.ownerId);
      if (!o) ps.owners.push((o = { ownerId: rw.ownerId, weeks: 0, pts: 0 }));
      o.weeks++;
      o.pts += pts;
      if (!p.owners.includes(rw.ownerId)) p.owners.push(rw.ownerId);
    }
  }
  for (const s of rawSnapshot().seasons) {
    const year = Number(s.league.season);
    const ownerOf: Record<number, string> = Object.fromEntries(s.rosters.map((r: any) => [r.roster_id, r.owner_id ?? `unowned-${r.roster_id}`]));
    const dr = s.drafts.find((d: any) => d.picks.length > 0);
    for (const pk of dr?.picks ?? []) {
      const pid = String(pk.player_id);
      if (map.has(pid)) map.get(pid)!.drafted.push({ year, round: pk.round, pick: pk.pick_no, ownerId: ownerOf[pk.roster_id] });
    }
    for (const [wk, list] of Object.entries<any[]>(s.transactions)) {
      for (const t of list) {
        if (t.status !== "complete") continue;
        const trade = t.type === "trade";
        for (const [pid, rid] of Object.entries<number>(t.adds ?? {}))
          map.get(pid)?.moves.push({ season: year, week: Number(wk), kind: trade ? "traded for" : t.type === "waiver" ? "claimed on waivers" : "added as a free agent", ownerId: ownerOf[rid] });
        for (const [pid, rid] of Object.entries<number>(t.drops ?? {}))
          map.get(pid)?.moves.push({ season: year, week: Number(wk), kind: trade ? "traded away" : "dropped", ownerId: ownerOf[rid] });
      }
    }
  }
  for (const p of map.values()) {
    p.seasons.sort((a, b) => a.year - b.year);
    p.moves.sort((a, b) => a.season - b.season || a.week - b.week);
    p.totalPts = r1(p.totalPts);
    p.startedPts = r1(p.startedPts);
  }
  return (pCache = map);
}

/* ---------- best ever ---------- */
export function bestEver() {
  const idx = [...playerIndex().values()];
  const m = getModel();
  const bestPlayers = [...idx].sort((a, b) => b.startedPts - a.startedPts).slice(0, 25);
  const byPos = Object.fromEntries(["QB", "RB", "WR", "TE", "K", "DEF"].map((pos) => [pos, idx.filter((p) => p.pos === pos).sort((a, b) => b.startedPts - a.startedPts).slice(0, 8)])) as Record<string, PlayerSummary[]>;
  const seasons = idx.flatMap((p) => p.seasons.map((s) => ({ p, year: s.year, pts: r1(s.pts) }))).sort((a, b) => b.pts - a.pts).slice(0, 20);
  const perf: { pid: string; pts: number; ownerId: string; season: number; week: number }[] = [];
  for (const rw of rosterWeeks()) for (const pid of rw.starters) perf.push({ pid, pts: rw.pp[pid] ?? 0, ownerId: rw.ownerId, season: rw.season, week: rw.week });
  const games = perf.sort((a, b) => b.pts - a.pts).slice(0, 20);
  const mostOwners = [...idx].filter((p) => p.owners.length >= 4).sort((a, b) => b.owners.length - a.owners.length || b.startedPts - a.startedPts).slice(0, 10);
  const drafts = new Map<string, number>();
  for (const p of idx) if (p.drafted.length >= 3) drafts.set(p.pid, p.drafted.length);
  const mostDrafted = idx.filter((p) => p.drafted.length >= 3).sort((a, b) => b.drafted.length - a.drafted.length || b.startedPts - a.startedPts).slice(0, 10);
  const bestTrades = trades().rows.filter((r) => r.winner).sort((a, b) => b.margin - a.margin).slice(0, 15);
  const bestWaivers = [...pickups().all].sort((a, b) => b.started - a.started).slice(0, 25);
  const bestPicks = m.seasons
    .flatMap((s) => (draftLab(s.year)?.steals ?? []).map((p) => ({ ...p, year: s.year })))
    .sort((a, b) => b.value - a.value)
    .slice(0, 15);
  const bestDrafts = m.seasons
    .flatMap((s) => (draftLab(s.year)?.grades ?? []).map((g) => ({ ownerId: g.ownerId, year: s.year, total: g.total, best: g.best })))
    .sort((a, b) => b.total - a.total)
    .slice(0, 10);
  const teams = m.seasons
    .filter((s) => s.complete)
    .flatMap((s) => s.teams.map((t) => ({ t, year: s.year })))
    .map((x) => ({ ...x, allPlay: x.t.allPlayGames ? x.t.allPlayWins / x.t.allPlayGames : 0 }));
  const bestTeams = [...teams].sort((a, b) => b.allPlay - a.allPlay).slice(0, 10);
  const bestScoring = [...teams].sort((a, b) => b.t.weeklyAvg - a.t.weeklyAvg).slice(0, 10);
  return { bestPlayers, byPos, seasons, games, mostOwners, mostDrafted, bestTrades, bestWaivers, bestPicks, bestDrafts, bestTeams, bestScoring };
}

/* ---------- GOAT ---------- */
export function goat() {
  const elo = eloRatings();
  return careers()
    .filter((c) => c.seasons >= 2)
    .map((c) => {
      const e = elo.get(c.id)?.rating ?? 1500;
      const parts = {
        titles: 25 * c.titles,
        finals: 10 * c.runnerUps,
        playoffs: 4 * c.playoffs,
        winRate: r1(80 * (c.winPct - 0.5)),
        elo: r1((e - 1500) / 10),
      };
      return { c, parts, total: r1(Object.values(parts).reduce((a, b) => a + b, 0)) };
    })
    .sort((a, b) => b.total - a.total);
}

/* ---------- milestones and record watch ---------- */
export function milestones() {
  const m = getModel();
  const cur = m.current;
  const rows = careers()
    .filter((c) => manager(c.id).active)
    .map((c) => {
      const nextWin = Math.ceil((c.wins + 1) / 25) * 25;
      const nextPts = Math.ceil((c.pf + 1) / 2500) * 2500;
      return { id: c.id, wins: c.wins, winsAway: nextWin - c.wins, nextWin, pf: Math.round(c.pf), ptsAway: Math.round(nextPts - c.pf), nextPts };
    })
    .sort((a, b) => a.winsAway - b.winsAway);
  const sr = seasonRecords();
  const topPf = [...cur.teams].sort((a, b) => b.pf - a.pf)[0];
  const watch = [
    { label: `Most points in a season (record ${sr.mostPoints[0]?.pf}, ${sr.mostPoints[0]?.season})`, holder: topPf.ownerId, value: `${topPf.pf} so far in ${cur.year}` },
    { label: `Best record in a season (record ${sr.bestRecord[0] ? rec(sr.bestRecord[0].wins, sr.bestRecord[0].losses, sr.bestRecord[0].ties) : "none"}, ${sr.bestRecord[0]?.season})`, holder: cur.teams[0].ownerId, value: `${rec(cur.teams[0].wins, cur.teams[0].losses, cur.teams[0].ties)} so far in ${cur.year}` },
  ];
  return { rows, watch };
}

/* ---------- timeline ---------- */
export type TimelineEvent = { year: number; order: number; kind: "league" | "title" | "join" | "leave" | "record" | "trade"; text: string };
export function timeline(): TimelineEvent[] {
  const m = getModel();
  const ev: TimelineEvent[] = [];
  const seen = new Set<string>();
  let prev = new Set<string>();
  m.seasons.forEach((s, i) => {
    const ids = new Set(s.teams.map((t) => t.ownerId));
    if (i === 0) ev.push({ year: s.year, order: 0, kind: "league", text: `Plainfield Fantasy begins with ${ids.size} managers.` });
    else {
      for (const id of ids) if (!prev.has(id) && !seen.has(id)) ev.push({ year: s.year, order: 1, kind: "join", text: `${manager(id).name} joins the league.` });
      for (const id of prev) if (!ids.has(id)) ev.push({ year: s.year, order: 1, kind: "leave", text: `${manager(id).name} leaves the league.` });
    }
    ids.forEach((id) => seen.add(id));
    prev = ids;
    if (s.complete && s.champion) {
      const t = s.teams.find((x) => x.ownerId === s.champion)!;
      ev.push({ year: s.year, order: 9, kind: "title", text: `${manager(s.champion).name} wins the ${s.year} title with ${t.teamName} (${t.wins}-${t.losses}).` });
    }
    const tr = trades().rows.filter((r) => r.season === s.year && r.winner).sort((a, b) => b.margin - a.margin)[0];
    if (tr) ev.push({ year: s.year, order: 5, kind: "trade", text: `Biggest trade of ${s.year}: ${manager(tr.winner!).name} came out ${tr.margin} points ahead.` });
  });
  // New league records for single-game scores, in the order they happened.
  const games = m.games.filter((g) => g.kind !== "consolation").sort((a, b) => a.season - b.season || a.week - b.week);
  let hi = 0, lo = 1e9, big = 0;
  for (const g of games) {
    const s = m.seasons.find((x) => x.year === g.season)!;
    if (!s.complete && g.week >= (m.nflWeek || s.latestWeek)) continue;
    for (const side of [g.a, g.b]) {
      if (side.points > hi && g.season * 100 + g.week > 202203) {
        if (hi > 0) ev.push({ year: g.season, order: 3, kind: "record", text: `New league record: ${manager(side.ownerId).name} scores ${side.points.toFixed(2)} in week ${g.week}.` });
      }
      hi = Math.max(hi, side.points);
      if (side.points > 0) lo = Math.min(lo, side.points);
    }
    const margin = Math.abs(g.a.points - g.b.points);
    if (margin > big) {
      if (big > 0 && g.season * 100 + g.week > 202203) ev.push({ year: g.season, order: 4, kind: "record", text: `Biggest blowout in league history: ${margin.toFixed(2)} points (week ${g.week}).` });
      big = margin;
    }
  }
  return ev.sort((a, b) => a.year - b.year || a.order - b.order);
}

/* ---------- rivalry pair ---------- */
export type Meeting = { season: number; week: number; label: string | null; aPts: number; bPts: number };
export function pairHistory(a: string, b: string) {
  const m = getModel();
  const meetings: Meeting[] = m.games
    .filter((g) => g.kind !== "consolation" && ((g.a.ownerId === a && g.b.ownerId === b) || (g.a.ownerId === b && g.b.ownerId === a)))
    .map((g) => {
      const A = g.a.ownerId === a ? g.a : g.b;
      const B = A === g.a ? g.b : g.a;
      return { season: g.season, week: g.week, label: g.label, aPts: A.points, bPts: B.points };
    })
    .filter((x) => {
      const s = m.seasons.find((q) => q.year === x.season)!;
      return s.complete || x.week < (m.nflWeek || s.latestWeek);
    })
    .sort((x, y) => y.season - x.season || y.week - x.week);
  const aWins = meetings.filter((x) => x.aPts > x.bPts).length;
  const bWins = meetings.filter((x) => x.aPts < x.bPts).length;
  const margins = meetings.map((x) => Math.abs(x.aPts - x.bPts));
  const avgMargin = margins.length ? margins.reduce((p, q) => p + q, 0) / margins.length : 0;
  const closest = [...meetings].sort((x, y) => Math.abs(x.aPts - x.bPts) - Math.abs(y.aPts - y.bPts))[0];
  const biggest = [...meetings].sort((x, y) => Math.abs(y.aPts - y.bPts) - Math.abs(x.aPts - x.bPts))[0];
  const feud = Math.min(100, Math.round(meetings.length * 8 * (1 - Math.min(avgMargin, 50) / 50)));
  return { meetings, aWins, bWins, ties: meetings.length - aWins - bWins, avgMargin: r1(avgMargin), closest, biggest, feud, aPf: r1(meetings.reduce((p, x) => p + x.aPts, 0)), bPf: r1(meetings.reduce((p, x) => p + x.bPts, 0)) };
}

export function pairs() {
  const ids = Object.keys(getModel().managers);
  const out: [string, string][] = [];
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) if (pairHistory(ids[i], ids[j]).meetings.length) out.push([ids[i], ids[j]]);
  return out;
}
