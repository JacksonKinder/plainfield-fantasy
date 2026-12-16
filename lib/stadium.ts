// The stadium page: championship banners for the rafters and a locker for every manager.
import { getModel, manager, teamIn, type TeamSeason } from "@/lib/league";
import { careers } from "@/lib/stats";
import { cardOf, identityIds, identityOf } from "@/lib/identity";
import { rec } from "@/lib/format";

export type StadiumBanner = {
  year: number;
  championId: string;
  teamName: string;
  record: string; // regular season
  score: { champion: number; runnerUp: number } | null; // the championship game
  runnerUp: { id: string; teamName: string } | null;
};

/** One banner per finished season, oldest first, plus the years still waiting for a champion. */
export function rafters(): { banners: StadiumBanner[]; open: number[] } {
  const m = getModel();
  const banners: StadiumBanner[] = [];
  for (const s of m.seasons) {
    if (!s.complete || !s.champion) continue;
    const t = teamIn(s.year, s.champion)!;
    const final = m.games.find((g) => g.season === s.year && g.label === "Championship");
    const mine = final && (final.a.ownerId === s.champion ? final.a : final.b.ownerId === s.champion ? final.b : null);
    const theirs = final && mine ? (mine === final.a ? final.b : final.a) : null;
    banners.push({
      year: s.year,
      championId: s.champion,
      teamName: t.teamName,
      record: rec(t.wins, t.losses, t.ties),
      score: mine && theirs ? { champion: mine.points, runnerUp: theirs.points } : null,
      runnerUp: s.runnerUp ? { id: s.runnerUp, teamName: teamIn(s.year, s.runnerUp)?.teamName ?? manager(s.runnerUp).name } : null,
    });
  }
  return { banners, open: m.seasons.filter((s) => !s.complete).map((s) => s.year) };
}

export type StadiumLocker = {
  id: string;
  name: string;
  color: string;
  active: boolean;
  teamName: string;
  jersey: number;
  firstSeason: number;
  years: number[];
  titleYears: number[];
  runnerUpYears: number[];
  record: string;
  winPct: number;
  playoffs: number;
  pf: number;
  best: { season: number; record: string; pf: number; teamName: string };
  bestWeek: { points: number; season: number; week: number } | null;
  signature: { name: string; pos: string; pts: number; weeks: number } | null;
  archetype: string;
};

/** Every manager who has played a season, active managers first, then alumni, each group by name. */
export function lockers(): StadiumLocker[] {
  const m = getModel();
  const byId = new Map(careers().map((c) => [c.id, c]));
  return identityIds().map((id) => {
    const c = byId.get(id)!;
    const mine: TeamSeason[] = m.seasons.flatMap((s) => s.teams.filter((t) => t.ownerId === id));
    const best = [...mine].sort((a, b) => b.wins - a.wins || b.pf - a.pf)[0];
    const done = m.seasons.filter((s) => s.complete);
    const card = cardOf(id);
    return {
      id,
      name: manager(id).name,
      color: manager(id).color,
      active: manager(id).active,
      teamName: mine[mine.length - 1].teamName,
      jersey: mine[0].rosterId,
      firstSeason: mine[0].season,
      years: mine.map((t) => t.season),
      titleYears: done.filter((s) => s.champion === id).map((s) => s.year),
      runnerUpYears: done.filter((s) => s.runnerUp === id).map((s) => s.year),
      record: rec(c.wins, c.losses, c.ties),
      winPct: c.winPct,
      playoffs: c.playoffs,
      pf: c.pf,
      best: { season: best.season, record: rec(best.wins, best.losses, best.ties), pf: best.pf, teamName: best.teamName },
      bestWeek: card.bestWeek,
      signature: card.signature,
      archetype: identityOf(id).archetype.name,
    };
  });
}
