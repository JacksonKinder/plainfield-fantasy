// Big play replays: the league's biggest offensive plays (nflverse play-by-play, boiled down by scripts/fetch-bigplays.mjs),
// joined to the league's own history so each play can say who started the player and how many fantasy points it was worth.
import fs from "node:fs";
import path from "node:path";
import { manager, teamIn } from "./league";

/* eslint-disable @typescript-eslint/no-explicit-any */

export type RawPlay = {
  id: string; season: number; week: number; post: boolean; date: string | null;
  off: string; def: string; home: string; away: string;
  qtr: number | null; time: string | null; down: number | null; togo: number | null; yl: number;
  type: "pass" | "run"; yards: number; td: boolean; fumbleLost: boolean;
  passLen: string | null; passLoc: string | null; runLoc: string | null; runGap: string | null;
  air: number | null; yac: number | null; shotgun: boolean;
  qb: { id: string | null; name: string | null } | null;
  target: { id: string | null; name: string | null };
  offScore: number | null; defScore: number | null; desc: string | null;
};

/** A league team's stake in a play: who had the player that week, and who they were playing. */
export type Stake = { ownerName: string; teamName: string; started: boolean; oppOwnerName: string | null; oppTeamName: string | null };
export type BigPlay = RawPlay & {
  targetStake: Stake | null;
  qbStake: Stake | null;
  /** Fantasy points the play was worth in the league's own scoring (approximate: see `points`). */
  pts: { target: number; qb: number | null };
};

let rawCache: { plays: RawPlay[]; generatedAt: string } | null = null;
let snapCache: any;
let idCache: Map<string, string> | null = null;

export function hasBigPlays() {
  return fs.existsSync(path.join(process.cwd(), "data/bigplays.json"));
}
function raw() {
  return (rawCache ??= JSON.parse(fs.readFileSync(path.join(process.cwd(), "data/bigplays.json"), "utf8")));
}
function snapshot(): any {
  return (snapCache ??= JSON.parse(fs.readFileSync(path.join(process.cwd(), "data/snapshot.json"), "utf8")));
}
/** gsis id (nflverse) -> Sleeper id */
function gsisToSleeper(): Map<string, string> {
  if (idCache) return idCache;
  const nfl = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data/nfl.json"), "utf8"));
  idCache = new Map(Object.entries(nfl.idmap as Record<string, string>).map(([sleeper, gsis]) => [gsis, sleeper]));
  return idCache;
}

const r1 = (n: number) => Math.round(n * 10) / 10;

/**
 * What a play was worth in the league's scoring. Yards, receptions, touchdowns and the per-reception size bonuses are counted.
 * Touchdown length bonuses count the biggest one that applies (50 plus, else 40 plus). Approximate: it does not model every setting.
 */
export function points(s: Record<string, number>, p: Pick<RawPlay, "type" | "yards" | "td">): { target: number; qb: number | null } {
  const g = (k: string) => (typeof s[k] === "number" ? s[k] : 0);
  const y = p.yards;
  const tdLen = (pre: string) => (y >= 50 ? g(`${pre}_td_50p`) : y >= 40 ? g(`${pre}_td_40p`) : 0);
  if (p.type === "run") return { target: r1(g("rush_yd") * y + (y >= 40 ? g("rush_40p") : 0) + (p.td ? g("rush_td") + tdLen("rush") : 0)), qb: null };
  const bucket = y < 5 ? "rec_0_4" : y < 10 ? "rec_5_9" : y < 20 ? "rec_10_19" : y < 30 ? "rec_20_29" : y < 40 ? "rec_30_39" : "rec_40p";
  return {
    target: r1(g("rec") + g("rec_yd") * y + g(bucket) + (p.td ? g("rec_td") + tdLen("rec") : 0)),
    qb: r1(g("pass_yd") * y + g("pass_cmp") + (y >= 40 ? g("pass_40p") : 0) + (p.td ? g("pass_td") + tdLen("pass") : 0)),
  };
}

type Roster = { ownerId: string; matchup: number; starters: Set<string>; players: Set<string>; oppRoster: number | null };

/** For one league season and week: which roster had each player, and whether he started. */
function weekRosters(season: number, week: number): { byRoster: Map<number, Roster>; owners: Map<number, string> } | null {
  const s = snapshot().seasons.find((x: any) => Number(x.league.season) === season);
  const games = s?.matchups?.[String(week)];
  if (!games) return null;
  const owners = new Map<number, string>(s.rosters.map((r: any) => [r.roster_id, String(r.owner_id)]));
  const byRoster = new Map<number, Roster>();
  for (const m of games) {
    byRoster.set(m.roster_id, { ownerId: owners.get(m.roster_id) ?? "", matchup: m.matchup_id, starters: new Set((m.starters ?? []).map(String)), players: new Set((m.players ?? []).map(String)), oppRoster: null });
  }
  for (const [rid, r] of byRoster) {
    const opp = [...byRoster].find(([o, x]) => o !== rid && x.matchup === r.matchup && r.matchup != null);
    r.oppRoster = opp ? opp[0] : null;
  }
  return { byRoster, owners };
}

function stakeFor(season: number, week: number, gsis: string | null): Stake | null {
  if (!gsis) return null;
  const sleeper = gsisToSleeper().get(gsis);
  const wk = sleeper ? weekRosters(season, week) : null;
  if (!sleeper || !wk) return null;
  for (const [rid, r] of wk.byRoster) {
    if (!r.players.has(sleeper) || !r.ownerId) continue;
    const opp = r.oppRoster != null ? wk.byRoster.get(r.oppRoster) : undefined;
    return {
      ownerName: manager(r.ownerId).name,
      teamName: teamIn(season, r.ownerId)?.teamName ?? manager(r.ownerId).name,
      started: r.starters.has(sleeper),
      oppOwnerName: opp?.ownerId ? manager(opp.ownerId).name : null,
      oppTeamName: opp?.ownerId ? teamIn(season, opp.ownerId)?.teamName ?? null : null,
    };
  }
  return null;
}

/** The plays the page offers: each season's longest plays, plus each season's longest plays that a league team actually started. */
export function bigPlays(perSeason = 20): { plays: BigPlay[]; seasons: number[]; total: number; generatedAt: string } {
  const d = raw();
  const seasons = [...new Set<number>(d.plays.map((p: RawPlay) => p.season))].sort((a, b) => b - a);
  const out: BigPlay[] = [];
  for (const season of seasons) {
    const scoring: Record<string, number> = snapshot().seasons.find((x: any) => Number(x.league.season) === season)?.league.scoring_settings ?? {};
    const all: BigPlay[] = d.plays
      .filter((p: RawPlay) => p.season === season)
      .map((p: RawPlay) => ({
        ...p,
        targetStake: p.post ? null : stakeFor(season, p.week, p.target.id),
        qbStake: p.post || !p.qb ? null : stakeFor(season, p.week, p.qb.id),
        pts: points(scoring, p),
      }));
    const top = all.slice(0, perSeason);
    const mine = all.filter((p) => p.targetStake?.started).slice(0, perSeason);
    const seen = new Set<string>();
    for (const p of [...top, ...mine]) if (!seen.has(p.id)) (seen.add(p.id), out.push(p));
  }
  return { plays: out, seasons, total: d.plays.length, generatedAt: d.generatedAt };
}
