// The museum: one exhibit hall per season, each artifact picked by a fixed rule (see lib/meta/museum.ts).
// Every plaque is written from templates over computed numbers. Nothing here invents a stat.
import { getModel, manager, season as seasonView, teamIn } from "./league";
import { championPath, seasonFacts, type PathGame } from "./keepsake";
import { draftLab, pickups, playerInfo, trades } from "./analytics";
import { arcs, ord } from "./narrative";
import { f1, f2, rec } from "./format";

const name = (id: string) => manager(id).name;
const tn = (year: number, id: string) => teamIn(year, id)?.teamName ?? name(id);
const list = (xs: string[]) => (xs.length < 2 ? (xs[0] ?? "no players") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
const inWeek = (week: number) => (week >= 1 ? `in week ${week}` : "before week 1");
const gameWeek = (week: number, label: string | null) => `week ${week}${label ? ` (${label.toLowerCase()})` : ""}`;

export type Trophy = {
  ownerId: string;
  teamName: string;
  seed: number;
  record: string;
  pf: number;
  bye: boolean;
  games: PathGame[];
  caption: string;
};

export type PlaqueKey = "record" | "heist" | "steal" | "waiver" | "heartbreak" | "arc";
export type Plaque = {
  key: PlaqueKey;
  title: string;
  who: string;
  stat: string;
  unit: string;
  caption: string;
  /** One line for the hall's door. */
  short: string;
  /** Higher is better. Used to pick each door's headline artifact; absent for artifacts with no single number. */
  measure?: number;
  player?: { pid: string; name: string; pos: string };
  facts?: string[];
  ranks?: number[];
};

export type WallFrame = { place: number; ownerId: string; teamName: string; record: string; pf: number; seed: number; madePlayoffs: boolean };

export type Hall = {
  year: number;
  complete: boolean;
  playoffTeams: number;
  teamCount: number;
  trophy: Trophy | null;
  plaques: Plaque[];
  wall: WallFrame[];
};

function trophyOf(year: number): Trophy | null {
  const s = seasonView(year);
  const t = s.champion ? teamIn(year, s.champion) : undefined;
  const path = championPath(year);
  const final = path.games[path.games.length - 1];
  if (!s.champion || !t || !final) return null;
  const wins = path.games.filter((g) => g.won).length;
  return {
    ownerId: s.champion,
    teamName: t.teamName,
    seed: t.rank,
    record: rec(t.wins, t.losses, t.ties),
    pf: t.pf,
    bye: path.bye,
    games: path.games,
    caption:
      `${t.teamName} went ${rec(t.wins, t.losses, t.ties)} and entered the playoffs as the ${ord(t.rank)} seed` +
      `${path.bye ? " with a first-round bye" : ""}. ${name(s.champion)} won ${wins} playoff game${wins === 1 ? "" : "s"} ` +
      `and took the title by beating ${tn(year, final.oppId)} ${f2(final.pts)} to ${f2(final.oppPts)} in week ${final.week}.`,
  };
}

function plaquesOf(year: number): Plaque[] {
  const s = seasonView(year);
  const f = seasonFacts(year);
  const span = s.complete ? "that season" : "this season so far";
  const out: Plaque[] = [];

  const h = f.highest;
  if (h) {
    out.push({
      key: "record",
      title: "The record week",
      who: h.ownerId,
      stat: f2(h.pts),
      unit: "points in one game",
      caption:
        `${tn(year, h.ownerId)} scored ${f2(h.pts)} ${h.pts > h.oppPts ? "to beat" : h.pts < h.oppPts ? "and still lost to" : "and tied"} ${tn(year, h.oppId)} ` +
        `(${f2(h.oppPts)}) in ${gameWeek(h.week, h.label)}. The average team score ${span} was ${f2(f.avgScore)}.`,
      short: `${name(h.ownerId)} scored ${f2(h.pts)} in week ${h.week}.`,
      measure: h.pts,
    });
  }

  const tr = trades()
    .rows.filter((r) => r.season === year && r.winner && r.sides.length === 2)
    .sort((a, b) => b.margin - a.margin)[0];
  if (tr) {
    const win = tr.sides.find((x) => x.ownerId === tr.winner)!;
    const lose = tr.sides.find((x) => x.ownerId !== tr.winner)!;
    out.push({
      key: "heist",
      title: "The heist",
      who: win.ownerId,
      stat: f1(tr.margin),
      unit: "point edge",
      caption:
        `${inWeek(tr.week).replace(/^./, (c) => c.toUpperCase())}, ${name(win.ownerId)} sent ${list(win.gives)} to ${name(lose.ownerId)} ` +
        `for ${list(win.gets)}. From that week to the end of the season${s.complete ? "" : " so far"}, the players ${name(win.ownerId)} got ` +
        `scored ${f1(win.getPts)} points and the players ${name(lose.ownerId)} got scored ${f1(lose.getPts)}.`,
      short: `${name(win.ownerId)} won a trade ${inWeek(tr.week)} by ${f1(tr.margin)} points.`,
      measure: tr.margin,
    });
  }

  const st = draftLab(year)?.steals[0];
  if (st && st.value > 0) {
    out.push({
      key: "steal",
      title: "The steal",
      who: st.ownerId,
      stat: `+${f1(st.value)}`,
      unit: "points of draft value",
      caption:
        `${name(st.ownerId)} took ${st.name} with the ${ord(st.pick)} pick (round ${st.round}). ${st.name} scored ${f1(st.pts)} ` +
        `regular-season points. The picks made within 6 spots of that pick averaged ${f1(st.expected)}.`,
      short: `${name(st.ownerId)} found ${st.name} with the ${ord(st.pick)} pick.`,
      measure: st.value,
      player: { pid: st.pid, name: st.name, pos: st.pos },
    });
  }

  const pk = pickups()
    .all.filter((p) => p.season === year && p.started > 0)
    .sort((a, b) => b.started - a.started)[0];
  if (pk) {
    const info = playerInfo(pk.pid);
    out.push({
      key: "waiver",
      title: "The waiver find",
      who: pk.ownerId,
      stat: f1(pk.started),
      unit: "points as a starter",
      caption:
        `${name(pk.ownerId)} added ${info.name} ${pk.kind === "waiver" ? "off waivers" : "as a free agent"} ${inWeek(pk.week)}. ` +
        `${info.name} then scored ${f1(pk.started)} points in ${pk.weeksStarted} week${pk.weeksStarted === 1 ? "" : "s"} in the starting lineup${s.complete ? "" : " so far"}.`,
      short: `${name(pk.ownerId)} added ${info.name} and got ${f1(pk.started)} starting points.`,
      measure: pk.started,
      player: { pid: pk.pid, name: info.name, pos: info.pos },
    });
  }

  const c = f.closest;
  if (c) {
    out.push({
      key: "heartbreak",
      title: "The heartbreak",
      who: c.oppId,
      stat: f2(c.margin),
      unit: "point loss",
      caption:
        `${tn(year, c.oppId)} scored ${f2(c.oppPts)} and lost to ${tn(year, c.ownerId)} (${f2(c.pts)}) by ${f2(c.margin)} points ` +
        `in ${gameWeek(c.week, c.label)}.`,
      short: `${name(c.oppId)} lost by ${f2(c.margin)} points in week ${c.week}.`,
      measure: -c.margin,
    });
  }

  const sa = arcs().find((a) => a.year === year);
  const arc = sa?.arcs.find((a) => a.kind === "comeback") ?? sa?.arcs.find((a) => a.kind === "collapse");
  const t = arc ? teamIn(year, arc.ownerId) : undefined;
  if (arc && t) {
    const early = arc.ranks[3];
    out.push({
      key: "arc",
      title: arc.kind === "comeback" ? "The comeback" : "The collapse",
      who: arc.ownerId,
      stat: `${ord(early)} to ${ord(t.rank)}`,
      unit: `after week ${arc.weeks[3]} to the end of the regular season`,
      caption: `${arc.headline}.`,
      short: `${arc.headline}.`,
      facts: arc.facts,
      ranks: arc.ranks,
    });
  }
  return out;
}

function wallOf(year: number): WallFrame[] {
  const s = seasonView(year);
  const key = (t: (typeof s.teams)[number]) => (s.complete && t.finish != null ? t.finish : 100 + t.rank);
  return [...s.teams]
    .sort((a, b) => key(a) - key(b))
    .map((t, i) => ({
      place: i + 1,
      ownerId: t.ownerId,
      teamName: t.teamName,
      record: rec(t.wins, t.losses, t.ties),
      pf: t.pf,
      seed: t.rank,
      madePlayoffs: t.madePlayoffs,
    }));
}

const hallCache = new Map<number, Hall>();

export function hall(year: number): Hall {
  const hit = hallCache.get(year);
  if (hit) return hit;
  const s = seasonView(year);
  const h: Hall = {
    year,
    complete: s.complete,
    playoffTeams: s.playoffTeams,
    teamCount: s.teams.length,
    trophy: trophyOf(year),
    plaques: plaquesOf(year),
    wall: wallOf(year),
  };
  hallCache.set(year, h);
  return h;
}

export type Door = {
  year: number;
  complete: boolean;
  champion: { ownerId: string; teamName: string } | null;
  headline: Plaque | null;
  /** Where the headline artifact ranks against the same artifact in every hall (1 = best in the museum). */
  rank: number;
  halls: number;
};

export function floorPlan(): Door[] {
  const halls = getModel().seasons.map((s) => hall(s.year));
  return halls.map((h) => {
    const ranked = h.plaques
      .filter((p) => p.measure != null)
      .map((p) => ({
        p,
        rank: 1 + halls.filter((o) => (o.plaques.find((q) => q.key === p.key)?.measure ?? -Infinity) > p.measure!).length,
      }));
    // Stable sort: a tie keeps plaque order, so the plaque that hangs first wins.
    const best = ranked.sort((a, b) => a.rank - b.rank)[0];
    return {
      year: h.year,
      complete: h.complete,
      champion: h.trophy && { ownerId: h.trophy.ownerId, teamName: h.trophy.teamName },
      headline: best?.p ?? null,
      rank: best?.rank ?? 0,
      halls: halls.length,
    };
  });
}
