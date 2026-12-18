// Turns the raw Sleeper snapshot (data/snapshot.json) into the numbers every page uses.
// Everything here runs at build time on the server.
import fs from "node:fs";
import path from "node:path";

/* eslint-disable @typescript-eslint/no-explicit-any */

export type Manager = {
  id: string;
  name: string;
  avatar: string | null;
  color: string;
  active: boolean; // in the current season's league
};

export type TeamSeason = {
  season: number;
  rosterId: number;
  ownerId: string;
  teamName: string;
  wins: number;
  losses: number;
  ties: number;
  pf: number;
  pa: number;
  rank: number;
  madePlayoffs: boolean;
  finish: number | null; // 1 = champion, 2 = runner-up ...
  h2hWins: number; // head-to-head only (no median games)
  h2hLosses: number;
  h2hTies: number;
  allPlayWins: number;
  allPlayGames: number;
  expectedWins: number;
  luck: number; // actual head-to-head wins minus expected wins
  weeklyAvg: number;
  weeklyStdev: number;
};

export type Side = { ownerId: string; rosterId: number; points: number };
export type Game = {
  season: number;
  week: number;
  kind: "regular" | "playoff" | "consolation";
  label: string | null; // "Championship", "Semifinals" ...
  a: Side;
  b: Side;
};

/** Third and fifth place games sit in the winners bracket but decide nothing about the title. */
export const isPlacement = (g: Pick<Game, "label">) => g.label === "Third place" || g.label === "Fifth place";
/** A game that counts: regular season or a real title-bracket game (no consolation, no placement games). */
export const isLeagueGame = (g: Pick<Game, "kind" | "label">) => g.kind !== "consolation" && !isPlacement(g);

export type Move = {
  season: number;
  week: number;
  when: number;
  kind: "trade" | "waiver" | "free agent";
  teams: { ownerId: string; rosterId: number; gets: string[]; gives: string[] }[];
};

export type BracketSlot = { ownerId: string | null; rosterId: number | null; from: string | null; points: number | null; feeder?: { game: number; kind: "w" | "l" } | null };
export type BracketGame = { id: number; round: number; week: number; label: string; slots: [BracketSlot, BracketSlot]; winner: string | null };

export type SeasonView = {
  year: number;
  leagueId: string;
  complete: boolean;
  playoffStart: number;
  playoffTeams: number;
  hasMedian: boolean;
  latestWeek: number; // newest week with any points, which may still be in progress
  lastFinalWeek: number; // newest week whose scores are final
  teams: TeamSeason[]; // sorted by rank
  champion: string | null;
  runnerUp: string | null;
  third: string | null;
  scoring: Record<string, number>;
  rosterPositions: string[];
  bracket: BracketGame[];
};

export type Pair = { w: number; l: number; t: number; pf: number; pa: number };

export type Model = {
  generatedAt: string;
  nflWeek: number; // the NFL week Sleeper says it is right now
  seasons: SeasonView[];
  current: SeasonView;
  managers: Record<string, Manager>;
  games: Game[]; // final games only: a week still being played is never counted in records or totals
  liveGames: Game[]; // games in a week still being played (partial scores), for live scoreboards only
  moves: Move[];
  h2h: Record<string, Pair>; // key `${a}|${b}`
};

const COLORS = [
  "#f3b63a", "#54c585", "#e8644f", "#6fb7e8", "#c58ae8", "#e8a0a0", "#9be86f",
  "#e8d86f", "#6fe8d4", "#e87fb5", "#8aa0e8", "#d9915a", "#a8b8a0", "#cfcfcf",
];

const r2 = (n: number) => Math.round(n * 100) / 100;

function build(): Model {
  const raw = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data/snapshot.json"), "utf8"));
  const players: Record<string, { name: string; pos: string; team: string }> = raw.players;
  const managers: Record<string, Manager> = {};
  const games: Game[] = [];
  const liveGames: Game[] = [];
  const moves: Move[] = [];
  const seasons: SeasonView[] = [];
  const latestYear = Math.max(...raw.seasons.map((s: any) => Number(s.league.season)));

  for (const s of raw.seasons) {
    const year = Number(s.league.season);
    const st = s.league.settings;
    const playoffStart: number = st.playoff_week_start;
    const hasMedian = st.league_average_match === 1;
    // A week is final once Sleeper has scored it (stat corrections applied). Until then its scores are partial.
    const lastScored: number = s.league.status === "complete" ? 99 : (st.last_scored_leg ?? 0);
    const isFinal = (week: number) => week <= lastScored;
    const users: Record<string, any> = Object.fromEntries(s.users.map((u: any) => [u.user_id, u]));
    const ownerOf: Record<number, string> = {};
    const teamName: Record<number, string> = {};

    for (const r of s.rosters) {
      const ownerId = r.owner_id ?? `unowned-${r.roster_id}`;
      ownerOf[r.roster_id] = ownerId;
      const u = users[ownerId];
      const display = u?.display_name ?? "Unowned";
      teamName[r.roster_id] = u?.metadata?.team_name?.trim() || `Team ${display}`;
      if (!managers[ownerId]) {
        managers[ownerId] = {
          id: ownerId,
          name: display,
          avatar: u?.avatar ?? null,
          color: COLORS[Object.keys(managers).length % COLORS.length],
          active: false,
        };
      }
      managers[ownerId].name = display; // later seasons win, so the newest display name is shown
      managers[ownerId].avatar = u?.avatar ?? managers[ownerId].avatar;
      if (year === latestYear) managers[ownerId].active = true;
    }

    // Playoff bracket → which weekly games are real playoff games, and who finished where.
    const wb: any[] = s.winners ?? [];
    const maxRound = wb.length ? Math.max(...wb.map((m) => m.r)) : 0;
    const bracketGame = new Map<string, { r: number; p?: number }>();
    const playoffRoster = new Set<number>();
    const finishOf: Record<number, number> = {};
    for (const m of wb) {
      for (const t of [m.t1, m.t2]) if (typeof t === "number") playoffRoster.add(t);
      if (typeof m.t1 === "number" && typeof m.t2 === "number") {
        const week = playoffStart + m.r - 1;
        bracketGame.set(`${week}:${Math.min(m.t1, m.t2)}-${Math.max(m.t1, m.t2)}`, { r: m.r, p: m.p });
      }
      if (m.p && m.w != null && m.l != null) {
        finishOf[m.w] = m.p;
        finishOf[m.l] = m.p + 1;
      }
    }
    const roundLabel = (info: { r: number; p?: number }) => {
      if (info.p === 1) return "Championship";
      if (info.p === 3) return "Third place";
      if (info.p === 5) return "Fifth place";
      if (info.r === maxRound - 1) return "Semifinals";
      return "Wild card";
    };

    // Weekly games.
    const seasonGames: Game[] = [];
    const weekPoints: Record<number, Record<number, number>> = {};
    let latestWeek = 0;
    let lastFinalWeek = 0;
    for (const [wk, list] of Object.entries<any[]>(s.matchups)) {
      const week = Number(wk);
      const byId = new Map<number, any[]>();
      for (const m of list) {
        if (m.matchup_id == null) continue;
        byId.set(m.matchup_id, [...(byId.get(m.matchup_id) ?? []), m]);
      }
      const anyPoints = list.some((m) => m.points > 0);
      if (!anyPoints) continue;
      latestWeek = Math.max(latestWeek, week);
      if (isFinal(week)) lastFinalWeek = Math.max(lastFinalWeek, week);
      weekPoints[week] = Object.fromEntries(list.map((m) => [m.roster_id, r2(m.points ?? 0)]));
      for (const pair of byId.values()) {
        if (pair.length !== 2) continue;
        const [x, y] = pair;
        const side = (m: any): Side => ({ ownerId: ownerOf[m.roster_id], rosterId: m.roster_id, points: r2(m.points ?? 0) });
        let kind: Game["kind"] = "regular";
        let label: string | null = null;
        if (week >= playoffStart) {
          const info = bracketGame.get(`${week}:${Math.min(x.roster_id, y.roster_id)}-${Math.max(x.roster_id, y.roster_id)}`);
          kind = info ? "playoff" : "consolation";
          label = info ? roundLabel(info) : "Consolation";
        }
        const game: Game = { season: year, week, kind, label, a: side(x), b: side(y) };
        (isFinal(week) ? seasonGames : liveGames).push(game);
      }
    }
    games.push(...seasonGames);

    const slotOf = (t: unknown, from: any, week: number): BracketSlot => {
      const feeder = from?.w != null ? { game: Number(from.w), kind: "w" as const } : from?.l != null ? { game: Number(from.l), kind: "l" as const } : null;
      if (typeof t === "number") return { ownerId: ownerOf[t], rosterId: t, from: null, points: weekPoints[week]?.[t] ?? null, feeder };
      const f = from?.w != null ? `Winner of game ${from.w}` : from?.l != null ? `Loser of game ${from.l}` : "TBD";
      return { ownerId: null, rosterId: null, from: f, points: null, feeder };
    };
    const bracket: BracketGame[] = wb.map((m: any) => {
      const week = playoffStart + m.r - 1;
      return {
        id: m.m,
        round: m.r,
        week,
        label: roundLabel({ r: m.r, p: m.p }),
        slots: [slotOf(m.t1, m.t1_from, week), slotOf(m.t2, m.t2_from, week)] as [BracketSlot, BracketSlot],
        winner: typeof m.w === "number" ? ownerOf[m.w] : null,
      };
    });

    // Per-team season lines.
    const teams: TeamSeason[] = s.rosters.map((r: any) => {
      const rid: number = r.roster_id;
      const regular = seasonGames.filter((g) => g.kind === "regular" && (g.a.rosterId === rid || g.b.rosterId === rid));
      let h2hWins = 0, h2hLosses = 0, h2hTies = 0;
      for (const g of regular) {
        const me = g.a.rosterId === rid ? g.a : g.b;
        const them = me === g.a ? g.b : g.a;
        if (me.points > them.points) h2hWins++;
        else if (me.points < them.points) h2hLosses++;
        else h2hTies++;
      }
      let apWins = 0, apGames = 0, expected = 0;
      const mine: number[] = [];
      for (const [wk, pts] of Object.entries(weekPoints)) {
        if (Number(wk) >= playoffStart || !isFinal(Number(wk))) continue;
        const others = Object.entries(pts).filter(([id]) => Number(id) !== rid).map(([, p]) => p);
        const me = pts[rid];
        if (me == null || !others.length) continue;
        mine.push(me);
        const w = others.reduce((acc, p) => acc + (me > p ? 1 : me === p ? 0.5 : 0), 0);
        apWins += w;
        apGames += others.length;
        expected += w / others.length;
      }
      const avg = mine.length ? mine.reduce((a, b) => a + b, 0) / mine.length : 0;
      const sd = mine.length ? Math.sqrt(mine.reduce((a, b) => a + (b - avg) ** 2, 0) / mine.length) : 0;
      const stt = r.settings;
      // Points for and against are summed from the weekly scores shown everywhere else on the site, so totals always
      // add up. (Sleeper's stored season total can miss a late stat correction: 2023 roster 9 is 1 point short there.)
      let pf = 0, pa = 0;
      for (const g of regular) {
        const me = g.a.rosterId === rid ? g.a : g.b;
        pf += me.points;
        pa += (me === g.a ? g.b : g.a).points;
      }
      return {
        season: year,
        rosterId: rid,
        ownerId: ownerOf[rid],
        teamName: teamName[rid],
        wins: stt.wins,
        losses: stt.losses,
        ties: stt.ties ?? 0,
        pf: r2(pf),
        pa: r2(pa),
        rank: 0,
        madePlayoffs: playoffRoster.has(rid),
        finish: finishOf[rid] ?? null,
        h2hWins,
        h2hLosses,
        h2hTies,
        allPlayWins: apWins,
        allPlayGames: apGames,
        expectedWins: r2(expected),
        luck: r2(h2hWins + h2hTies / 2 - expected),
        weeklyAvg: r2(avg),
        weeklyStdev: r2(sd),
      };
    });
    teams.sort((a, b) => b.wins + b.ties / 2 - (a.wins + a.ties / 2) || b.pf - a.pf);
    teams.forEach((t, i) => (t.rank = i + 1));

    const byFinish = (n: number) => teams.find((t) => t.finish === n)?.ownerId ?? null;
    seasons.push({
      year,
      leagueId: s.league.league_id,
      complete: s.league.status === "complete",
      playoffStart,
      playoffTeams: st.playoff_teams,
      hasMedian,
      latestWeek,
      lastFinalWeek,
      teams,
      champion: s.league.status === "complete" ? byFinish(1) : null,
      runnerUp: s.league.status === "complete" ? byFinish(2) : null,
      third: s.league.status === "complete" ? byFinish(3) : null,
      scoring: s.league.scoring_settings,
      rosterPositions: s.league.roster_positions,
      bracket,
    });

    // Transactions.
    const label = (pid: string) => {
      const p = players[pid];
      return p ? `${p.name} (${p.pos}${p.team && p.team !== "FA" ? ", " + p.team : ""})` : `Player ${pid}`;
    };
    for (const [wk, list] of Object.entries<any[]>(s.transactions)) {
      for (const t of list) {
        if (t.status !== "complete") continue;
        const kind: Move["kind"] = t.type === "trade" ? "trade" : t.type === "waiver" ? "waiver" : "free agent";
        const rids: number[] = t.roster_ids ?? [];
        const teamsInvolved = rids.map((rid) => {
          const gets = Object.entries<number>(t.adds ?? {}).filter(([, to]) => to === rid).map(([pid]) => label(pid));
          const gives = Object.entries<number>(t.drops ?? {}).filter(([, from]) => from === rid).map(([pid]) => label(pid));
          for (const dp of t.draft_picks ?? []) {
            const text = `${dp.season} round ${dp.round} pick`;
            if (dp.owner_id === rid) gets.push(text);
            if (dp.previous_owner_id === rid) gives.push(text);
          }
          return { ownerId: ownerOf[rid], rosterId: rid, gets, gives };
        });
        moves.push({ season: year, week: Number(wk), when: t.created, kind, teams: teamsInvolved });
      }
    }
  }

  seasons.sort((a, b) => a.year - b.year);
  moves.sort((a, b) => b.when - a.when);

  // Head-to-head between managers, all seasons, regular season + real playoff games.
  const h2h: Record<string, Pair> = {};
  const bump = (a: string, b: string, pf: number, pa: number) => {
    const k = `${a}|${b}`;
    const p = (h2h[k] ??= { w: 0, l: 0, t: 0, pf: 0, pa: 0 });
    if (pf > pa) p.w++;
    else if (pf < pa) p.l++;
    else p.t++;
    p.pf += pf;
    p.pa += pa;
  };
  for (const g of games) {
    if (g.kind === "consolation") continue;
    bump(g.a.ownerId, g.b.ownerId, g.a.points, g.b.points);
    bump(g.b.ownerId, g.a.ownerId, g.b.points, g.a.points);
  }

  return {
    generatedAt: raw.generatedAt,
    nflWeek: raw.state?.week ?? 0,
    seasons,
    current: seasons[seasons.length - 1],
    managers,
    games,
    liveGames,
    moves,
    h2h,
  };
}

let cached: Model | null = null;
export function getModel(): Model {
  return (cached ??= build());
}

export function season(year: number): SeasonView {
  const s = getModel().seasons.find((x) => x.year === year);
  if (!s) throw new Error(`No season ${year}`);
  return s;
}

/** True once a week's scores are final. Pages that read raw weekly data use this to skip a week still being played. */
export function isFinalWeek(year: number, week: number): boolean {
  return week <= season(year).lastFinalWeek;
}

export function teamIn(year: number, ownerId: string): TeamSeason | undefined {
  return season(year).teams.find((t) => t.ownerId === ownerId);
}

export function manager(id: string): Manager {
  return getModel().managers[id] ?? { id, name: "Unknown", avatar: null, color: "#999", active: false };
}
