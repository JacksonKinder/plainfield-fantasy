// Big play replays: the league's biggest offensive plays (nflverse play-by-play, boiled down by scripts/fetch-bigplays.mjs),
// joined to the league's own history so each play can say who started the player and how many fantasy points it was worth.
import fs from "node:fs";
import path from "node:path";
import { manager, teamIn } from "./league";
import { pointsBreakdown, sumLines, verdict, type Breakdown, type Verdict } from "./consequence";
import { officialClipUrl, youtubeId } from "./clips";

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
export type Stake = { ownerName: string; teamName: string; started: boolean; oppOwnerName: string | null; oppTeamName: string | null; myScore: number | null; oppScore: number | null };
export type BigPlay = RawPlay & {
  targetStake: Stake | null;
  qbStake: Stake | null;
  /** Fantasy points the play was worth in the league's own scoring (approximate: see `points`). */
  pts: { target: number; qb: number | null };
  /** The same points, line by line. */
  breakdown: Breakdown;
  /** A YouTube video id from data/clips.json (embeddable), and an official video link (nfl.com or YouTube), if one is saved for this play. */
  clip: string | null;
  clipUrl: string | null;
};
/** A play that mattered to a league matchup, and why. */
export type VaultEntry = BigPlay & { verdict: Verdict; who: "target" | "qb"; stake: Stake };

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

type Roster = { ownerId: string; matchup: number; points: number; starters: Set<string>; players: Set<string>; oppRoster: number | null };

/** For one league season and week: which roster had each player, and whether he started. */
function weekRosters(season: number, week: number): { byRoster: Map<number, Roster>; owners: Map<number, string> } | null {
  const s = snapshot().seasons.find((x: any) => Number(x.league.season) === season);
  const games = s?.matchups?.[String(week)];
  if (!games) return null;
  const owners = new Map<number, string>(s.rosters.map((r: any) => [r.roster_id, String(r.owner_id)]));
  const byRoster = new Map<number, Roster>();
  for (const m of games) {
    byRoster.set(m.roster_id, { ownerId: owners.get(m.roster_id) ?? "", matchup: m.matchup_id, points: Number(m.points ?? 0), starters: new Set((m.starters ?? []).map(String)), players: new Set((m.players ?? []).map(String)), oppRoster: null });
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
      myScore: r.points,
      oppScore: opp ? opp.points : null,
    };
  }
  return null;
}

let clipCache: Record<string, string> | null = null;
function clips(): Record<string, string> {
  if (clipCache) return clipCache;
  const f = path.join(process.cwd(), "data/clips.json");
  return (clipCache = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : {});
}

function scoringFor(season: number): Record<string, number> {
  return snapshot().seasons.find((x: any) => Number(x.league.season) === season)?.league.scoring_settings ?? {};
}

function decorate(p: RawPlay, scoring: Record<string, number>): BigPlay {
  const breakdown = pointsBreakdown(scoring, p);
  return {
    ...p,
    targetStake: p.post ? null : stakeFor(p.season, p.week, p.target.id),
    qbStake: p.post || !p.qb ? null : stakeFor(p.season, p.week, p.qb.id),
    pts: { target: sumLines(breakdown.target), qb: breakdown.qb ? sumLines(breakdown.qb) : null },
    breakdown,
    clip: youtubeId(clips()[p.id]),
    clipUrl: officialClipUrl(clips()[p.id]),
  };
}

/** Every saved play for one player (by Sleeper id) in one league season and week, for the links in alerts. */
export function playsForPlayer(sleeperId: string, season: number, week: number): BigPlay[] {
  let gsis: string | undefined;
  for (const [g, s] of gsisToSleeper()) if (s === sleeperId) gsis = g;
  if (!gsis) return [];
  const scoring = scoringFor(season);
  return raw()
    .plays.filter((p: RawPlay) => p.season === season && p.week === week && !p.post && (p.target.id === gsis || p.qb?.id === gsis))
    .map((p: RawPlay) => decorate(p, scoring));
}

/** Past big plays that mattered: a starter's play that won the matchup, or a bench player's play worth more than the margin of a loss. Closest games first. */
export function vault(): { entries: VaultEntry[]; checked: number } {
  const out: VaultEntry[] = [];
  let checked = 0;
  for (const season of [...new Set<number>(raw().plays.map((p: RawPlay) => p.season))]) {
    const scoring = scoringFor(season);
    for (const p of raw().plays as RawPlay[]) {
      if (p.season !== season || p.post) continue;
      const bp = decorate(p, scoring);
      const sides: { who: "target" | "qb"; stake: Stake | null; pts: number | null }[] = [
        { who: "target", stake: bp.targetStake, pts: bp.pts.target },
        { who: "qb", stake: bp.qbStake, pts: bp.pts.qb },
      ];
      let best: VaultEntry | null = null;
      for (const s of sides) {
        if (!s.stake || s.pts === null || s.stake.myScore === null || s.stake.oppScore === null) continue;
        checked++;
        const v = verdict({ started: s.stake.started, pts: s.pts, myScore: s.stake.myScore, oppScore: s.stake.oppScore });
        if (v && (!best || v.margin < best.verdict.margin)) best = { ...bp, verdict: v, who: s.who, stake: s.stake };
      }
      if (best) out.push(best);
    }
  }
  out.sort((a, b) => a.verdict.margin - b.verdict.margin || b.yards - a.yards);
  return { entries: out, checked };
}

/** The plays the page offers: each season's longest plays, plus each season's longest plays that a league team actually started. */
export function bigPlays(perSeason = 20): { plays: BigPlay[]; seasons: number[]; total: number; generatedAt: string } {
  const d = raw();
  const seasons = [...new Set<number>(d.plays.map((p: RawPlay) => p.season))].sort((a, b) => b - a);
  const out: BigPlay[] = [];
  for (const season of seasons) {
    const scoring = scoringFor(season);
    const all: BigPlay[] = d.plays.filter((p: RawPlay) => p.season === season).map((p: RawPlay) => decorate(p, scoring));
    const top = all.slice(0, perSeason);
    const mine = all.filter((p) => p.targetStake?.started).slice(0, perSeason);
    const seen = new Set<string>();
    for (const p of [...top, ...mine]) if (!seen.has(p.id)) (seen.add(p.id), out.push(p));
  }
  return { plays: out, seasons, total: d.plays.length, generatedAt: d.generatedAt };
}
