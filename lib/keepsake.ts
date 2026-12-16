// Keepsake and print: season book, newsletters, certificate, poster, reel and time capsule.
// Every number comes from the league model. Text is written from templates and never invents a stat.
import fs from "node:fs";
import path from "node:path";
import { getModel, isLeagueGame, manager, season as seasonView, teamIn, type Game } from "./league";
import { draftLab, lineups, pickups, pLabel, rosterWeeks, trades, type LineupWeek } from "./analytics";
import { weekSnapshots, type SnapRow } from "./series";
import { f1, f2, rec } from "./format";

const name = (id: string) => manager(id).name;
const tn = (year: number, id: string) => teamIn(year, id)?.teamName ?? name(id);
const ord = (n: number) => {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
};
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

/** The year to open when a keepsake route is visited without a year: the latest finished season, else the current one. */
export function defaultYear(): number {
  const m = getModel();
  return [...m.seasons].reverse().find((s) => s.complete)?.year ?? m.current.year;
}

/* ---------- shared game lines ---------- */
export type Line = { week: number; label: string | null; ownerId: string; oppId: string; pts: number; oppPts: number };

// Finished games only: no consolation games and no week still being played (same rule as the weekly recaps).
function finishedGames(year: number): Game[] {
  const m = getModel();
  const s = seasonView(year);
  return m.games.filter(
    (g) => g.season === year && isLeagueGame(g) && (s.complete || (m.nflWeek > 0 ? g.week < m.nflWeek : g.week < s.latestWeek)),
  );
}

const toLines = (gs: Game[]): Line[] =>
  gs
    .flatMap((g) => [
      { week: g.week, label: g.label, ownerId: g.a.ownerId, oppId: g.b.ownerId, pts: g.a.points, oppPts: g.b.points },
      { week: g.week, label: g.label, ownerId: g.b.ownerId, oppId: g.a.ownerId, pts: g.b.points, oppPts: g.a.points },
    ])
    .filter((l) => l.pts > 0);

const topBy = <T,>(xs: T[], cmp: (a: T, b: T) => number): T | null => (xs.length ? [...xs].sort(cmp)[0] : null);

/* ---------- starter points per player ---------- */
type StarterTotal = { pid: string; label: string; pts: number; weeks: number };

function starterTotals(year: number): Map<string, StarterTotal[]> {
  // Only weeks the team itself played a counting game (no byes, no eliminated or consolation teams).
  const played = new Set(finishedGames(year).flatMap((g) => [`${g.week}|${g.a.ownerId}`, `${g.week}|${g.b.ownerId}`]));
  const byOwner = new Map<string, Map<string, StarterTotal>>();
  for (const rw of rosterWeeks()) {
    if (rw.season !== year || !played.has(`${rw.week}|${rw.ownerId}`)) continue;
    const mine = byOwner.get(rw.ownerId) ?? new Map<string, StarterTotal>();
    for (const pid of rw.starters) {
      const cur = mine.get(pid) ?? { pid, label: pLabel(pid), pts: 0, weeks: 0 };
      cur.pts += rw.pp[pid] ?? 0;
      cur.weeks += 1;
      mine.set(pid, cur);
    }
    byOwner.set(rw.ownerId, mine);
  }
  return new Map([...byOwner].map(([o, mp]) => [o, [...mp.values()].sort((a, b) => b.pts - a.pts)]));
}

/* ---------- champion path ---------- */
export type PathGame = { label: string; week: number; oppId: string; pts: number; oppPts: number; won: boolean };

export function championPath(year: number): { games: PathGame[]; bye: boolean } {
  const s = seasonView(year);
  const champ = s.champion;
  if (!champ) return { games: [], bye: false };
  const mine = s.bracket
    .filter((g) => g.slots.some((x) => x.ownerId === champ) && g.slots.every((x) => x.ownerId && x.points != null))
    .sort((a, b) => a.round - b.round);
  const games = mine.map((g) => {
    const me = g.slots.find((x) => x.ownerId === champ)!;
    const opp = g.slots.find((x) => x.ownerId !== champ)!;
    return { label: g.label, week: g.week, oppId: opp.ownerId!, pts: me.points!, oppPts: opp.points!, won: g.winner === champ };
  });
  const firstRound = Math.min(...s.bracket.map((g) => g.round));
  const champFirst = s.bracket.filter((g) => g.slots.some((x) => x.ownerId === champ)).sort((a, b) => a.round - b.round)[0];
  return { games, bye: !!champFirst && champFirst.round > firstRound };
}

/* ---------- season facts (poster, reel, records page) ---------- */
export type SeasonFacts = {
  year: number;
  complete: boolean;
  teamCount: number;
  weeksPlayed: number;
  gamesPlayed: number;
  totalPoints: number;
  avgScore: number;
  highest: Line | null;
  lowest: Line | null;
  blowout: (Line & { margin: number }) | null;
  closest: (Line & { margin: number }) | null;
  topTeam: { ownerId: string; teamName: string; pf: number } | null;
  bestRecord: { ownerId: string; teamName: string; record: string; pf: number } | null;
  luckiest: { ownerId: string; teamName: string; luck: number } | null;
  unluckiest: { ownerId: string; teamName: string; luck: number } | null;
  mvp: { ownerId: string; label: string; pts: number; weeks: number } | null;
  draft: { ownerId: string; label: string; round: number; pick: number; value: number; pts: number } | null;
  pickup: { ownerId: string; label: string; week: number; pts: number; weeks: number } | null;
  tradeCount: number;
  trade: { week: number; winnerId: string; loserId: string | null; margin: number; winnerGets: string[] } | null;
  regret: { ownerId: string; week: number; gap: number } | null;
  efficiencyLeader: { ownerId: string; efficiency: number } | null;
};

const factsCache = new Map<number, SeasonFacts>();

export function seasonFacts(year: number): SeasonFacts {
  const hit = factsCache.get(year);
  if (hit) return hit;
  const s = seasonView(year);
  const gs = finishedGames(year).filter((g) => g.a.points + g.b.points > 0);
  const lines = toLines(gs);
  const winners = lines.filter((l) => l.pts > l.oppPts).map((l) => ({ ...l, margin: l.pts - l.oppPts }));
  const totalPoints = sum(gs.flatMap((g) => [g.a.points, g.b.points]));
  const teamScores = gs.length * 2;
  const topTeam = topBy(s.teams, (a, b) => b.pf - a.pf);
  const best = topBy(s.teams, (a, b) => b.wins - a.wins || b.pf - a.pf);
  const lucky = topBy(s.teams, (a, b) => b.luck - a.luck);
  const unlucky = topBy(s.teams, (a, b) => a.luck - b.luck);
  const mvpRow = topBy(
    [...starterTotals(year)].flatMap(([ownerId, list]) => (list[0] ? [{ ownerId, ...list[0] }] : [])),
    (a, b) => b.pts - a.pts,
  );
  const dl = draftLab(year);
  const steal = dl?.steals[0];
  const pk = topBy(pickups().all.filter((p) => p.season === year && p.started > 0), (a, b) => b.started - a.started);
  const tr = trades().rows.filter((r) => r.season === year);
  const bigTrade = topBy(tr.filter((r) => r.winner && r.sides.length === 2), (a, b) => b.margin - a.margin);
  const lw = lineups(year);
  const weeksSeen = new Set(gs.map((g) => g.week));
  const regret = topBy(lw.weeks.filter((w) => weeksSeen.has(w.week) && w.gap > 0), (a, b) => b.gap - a.gap);
  const eff = lw.teams[0];

  const facts: SeasonFacts = {
    year,
    complete: s.complete,
    teamCount: s.teams.length,
    weeksPlayed: weeksSeen.size,
    gamesPlayed: gs.length,
    totalPoints,
    avgScore: teamScores ? totalPoints / teamScores : 0,
    highest: topBy(lines, (a, b) => b.pts - a.pts),
    lowest: topBy(lines, (a, b) => a.pts - b.pts),
    blowout: topBy(winners, (a, b) => b.margin - a.margin),
    closest: topBy(winners, (a, b) => a.margin - b.margin),
    topTeam: topTeam && { ownerId: topTeam.ownerId, teamName: topTeam.teamName, pf: topTeam.pf },
    bestRecord: best && { ownerId: best.ownerId, teamName: best.teamName, record: rec(best.wins, best.losses, best.ties), pf: best.pf },
    luckiest: lucky && { ownerId: lucky.ownerId, teamName: lucky.teamName, luck: lucky.luck },
    unluckiest: unlucky && { ownerId: unlucky.ownerId, teamName: unlucky.teamName, luck: unlucky.luck },
    mvp: mvpRow && { ownerId: mvpRow.ownerId, label: mvpRow.label, pts: mvpRow.pts, weeks: mvpRow.weeks },
    draft: steal ? { ownerId: steal.ownerId, label: `${steal.name} (${steal.pos})`, round: steal.round, pick: steal.pick, value: steal.value, pts: steal.pts } : null,
    pickup: pk ? { ownerId: pk.ownerId, label: pLabel(pk.pid), week: pk.week, pts: pk.started, weeks: pk.weeksStarted } : null,
    tradeCount: tr.length,
    trade: bigTrade
      ? {
          week: bigTrade.week,
          winnerId: bigTrade.winner!,
          loserId: bigTrade.sides.find((x) => x.ownerId !== bigTrade.winner)?.ownerId ?? null,
          margin: bigTrade.margin,
          winnerGets: bigTrade.sides.find((x) => x.ownerId === bigTrade.winner)?.gets ?? [],
        }
      : null,
    regret: regret ? { ownerId: regret.ownerId, week: regret.week, gap: regret.gap } : null,
    efficiencyLeader: eff && eff.weeks > 0 ? { ownerId: eff.ownerId, efficiency: eff.efficiency } : null,
  };
  factsCache.set(year, facts);
  return facts;
}

/* ---------- one page per manager ---------- */
export type ManagerPage = {
  ownerId: string;
  teamName: string;
  rank: number;
  record: string;
  pf: number;
  pa: number;
  finish: number | null;
  madePlayoffs: boolean;
  best: Line | null;
  worst: Line | null;
  mvp: { label: string; pts: number; weeks: number } | null;
  pickup: { label: string; week: number; pts: number; weeks: number } | null;
  draft: { label: string; round: number; pick: number; value: number } | null;
  trade: { week: number; gets: string[]; gives: string[]; net: number; withId: string | null } | null;
  paragraph: string;
};

const pageCache = new Map<number, ManagerPage[]>();

export function managerPages(year: number): ManagerPage[] {
  const hit = pageCache.get(year);
  if (hit) return hit;
  const s = seasonView(year);
  const lines = toLines(finishedGames(year).filter((g) => g.a.points + g.b.points > 0));
  const totals = starterTotals(year);
  const dl = draftLab(year);
  const allPickups = pickups().all.filter((p) => p.season === year && p.started > 0);
  const allTrades = trades().rows.filter((r) => r.season === year);

  const pages = s.teams.map((t): ManagerPage => {
    const mine = lines.filter((l) => l.ownerId === t.ownerId);
    const best = topBy(mine, (a, b) => b.pts - a.pts);
    const worst = topBy(mine, (a, b) => a.pts - b.pts);
    const mv = totals.get(t.ownerId)?.[0];
    const pk = topBy(allPickups.filter((p) => p.ownerId === t.ownerId), (a, b) => b.started - a.started);
    const dp = dl?.grades.find((g) => g.ownerId === t.ownerId)?.best;
    const myTrades = allTrades.filter((r) => r.sides.some((x) => x.ownerId === t.ownerId));
    const tr = topBy(myTrades, (a, b) => b.margin - a.margin);
    const side = tr?.sides.find((x) => x.ownerId === t.ownerId);
    const other = tr?.sides.find((x) => x.ownerId !== t.ownerId);
    const record = rec(t.wins, t.losses, t.ties);

    const finish = s.complete ? t.finish : null;
    const outcome = s.complete
      ? finish === 1
        ? "They won the championship."
        : finish === 2
          ? "They lost in the championship game."
          : finish === 3
            ? "They finished third."
            : t.madePlayoffs
              ? "They made the playoffs."
              : "They missed the playoffs."
      : t.madePlayoffs
        ? "They are in the playoff field."
        : "They did not make the playoffs.";
    const luck =
      t.luck >= 1
        ? `Schedule luck added about ${f1(t.luck)} wins.`
        : t.luck <= -1
          ? `Schedule luck cost about ${f1(Math.abs(t.luck))} wins.`
          : "Schedule luck was close to neutral.";
    const paragraph = [
      `${t.teamName} finished ${ord(t.rank)} in the standings at ${record}, with ${f1(t.pf)} points for and ${f1(t.pa)} against.`,
      outcome,
      best && worst ? `Their best week was ${f2(best.pts)} in week ${best.week} and their worst was ${f2(worst.pts)} in week ${worst.week}.` : "",
      mv ? `${mv.label} was their top starter with ${f1(mv.pts)} points.` : "",
      luck,
    ]
      .filter(Boolean)
      .join(" ");

    return {
      ownerId: t.ownerId,
      teamName: t.teamName,
      rank: t.rank,
      record,
      pf: t.pf,
      pa: t.pa,
      finish,
      madePlayoffs: t.madePlayoffs,
      best,
      worst,
      mvp: mv ? { label: mv.label, pts: mv.pts, weeks: mv.weeks } : null,
      pickup: pk ? { label: pLabel(pk.pid), week: pk.week, pts: pk.started, weeks: pk.weeksStarted } : null,
      draft: dp ? { label: `${dp.name} (${dp.pos})`, round: dp.round, pick: dp.pick, value: dp.value } : null,
      trade: tr && side ? { week: tr.week, gets: side.gets, gives: side.gives, net: side.net, withId: other?.ownerId ?? null } : null,
      paragraph,
    };
  });
  pageCache.set(year, pages);
  return pages;
}

/* ---------- certificate ---------- */
export function certificate(year: number) {
  const s = seasonView(year);
  if (!s.complete || !s.champion) return null;
  const team = teamIn(year, s.champion)!;
  const finals = s.bracket
    .filter((g) => g.winner === s.champion && g.slots.every((x) => x.points != null))
    .sort((a, b) => b.round - a.round)[0];
  const me = finals?.slots.find((x) => x.ownerId === s.champion);
  const opp = finals?.slots.find((x) => x.ownerId !== s.champion);
  return {
    year,
    ownerId: s.champion,
    managerName: name(s.champion),
    teamName: team.teamName,
    record: rec(team.wins, team.losses, team.ties),
    pf: team.pf,
    final: me && opp && opp.ownerId ? { pts: me.points!, oppPts: opp.points!, oppTeam: tn(year, opp.ownerId) } : null,
  };
}

/* ---------- weekly newsletter ---------- */
export function newsletterParams(): { year: string; week: string }[] {
  return getModel().seasons.flatMap((s) =>
    [...new Set(finishedGames(s.year).filter((g) => g.a.points + g.b.points > 0).map((g) => g.week))]
      .sort((a, b) => a - b)
      .map((w) => ({ year: String(s.year), week: String(w) })),
  );
}

export function scoredWeeks(year: number): number[] {
  return [...new Set(finishedGames(year).filter((g) => g.a.points + g.b.points > 0).map((g) => g.week))].sort((a, b) => a - b);
}

export type Newsletter = {
  year: number;
  week: number;
  label: string;
  games: { label: string | null; aId: string; bId: string; aPts: number; bPts: number }[];
  headline: { aId: string; bId: string; aPts: number; bPts: number; reason: string };
  top: Line;
  worstLoss: (Line & { margin: number }) | null;
  blunder: LineupWeek | null;
  standings: { title: string; rows: SnapRow[] };
};

export function newsletter(year: number, week: number): Newsletter | null {
  const gs = finishedGames(year).filter((g) => g.week === week && g.a.points + g.b.points > 0);
  if (!gs.length) return null;
  const s = seasonView(year);
  const lines = toLines(gs);
  const top = topBy(lines, (a, b) => b.pts - a.pts)!;
  const losses = lines.filter((l) => l.pts < l.oppPts).map((l) => ({ ...l, margin: l.oppPts - l.pts }));
  const title = gs.find((g) => g.label === "Championship");
  const hot = topBy(gs, (a, b) => b.a.points + b.b.points - (a.a.points + a.b.points))!;
  const hg = title ?? hot;
  const label = gs.find((g) => g.label && g.label !== "Wild card")?.label ?? (gs.some((g) => g.label) ? "Wild card round" : "Regular season");
  const blunder = topBy(lineups(year).weeks.filter((w) => w.week === week && w.gap > 0), (a, b) => b.gap - a.gap);
  const snaps = weekSnapshots(year).filter((x) => x.week <= week);
  const snap = snaps[snaps.length - 1];
  const regularWeek = week < s.playoffStart;
  return {
    year,
    week,
    label,
    games: gs.map((g) => ({ label: g.label, aId: g.a.ownerId, bId: g.b.ownerId, aPts: g.a.points, bPts: g.b.points })),
    headline: {
      aId: hg.a.ownerId,
      bId: hg.b.ownerId,
      aPts: hg.a.points,
      bPts: hg.b.points,
      reason: title ? "The championship game." : `The highest combined score of the week, ${f2(hg.a.points + hg.b.points)} points.`,
    },
    top,
    worstLoss: topBy(losses, (a, b) => b.margin - a.margin),
    blunder,
    standings: {
      title: snap ? (regularWeek ? `Standings after week ${snap.week}` : `Regular season final standings (week ${snap.week})`) : "Standings",
      rows: snap?.rows ?? [],
    },
  };
}

/* ---------- reel ---------- */
export type ReelSlide = { kicker: string; big: string; text: string; tone: "gold" | "win" | "loss" | "plain" };

export function reelSlides(year: number): ReelSlide[] {
  const s = seasonView(year);
  const f = seasonFacts(year);
  const run = championPath(year);
  const slides: ReelSlide[] = [];
  const add = (kicker: string, big: string, text: string, tone: ReelSlide["tone"] = "plain") => slides.push({ kicker, big, text, tone });

  add("Plainfield Fantasy", `${year} in review`, `${f.teamCount} teams, ${f.weeksPlayed} scored weeks and ${f.gamesPlayed} games. Here is how it went.`, "gold");
  add("Points", Math.round(f.totalPoints).toLocaleString("en-US"), `points scored across the season, an average of ${f1(f.avgScore)} per team per game.`);
  if (f.highest)
    add("Highest score", f2(f.highest.pts), `${tn(year, f.highest.ownerId)} against ${tn(year, f.highest.oppId)} in week ${f.highest.week}.`, "win");
  if (f.blowout)
    add("Biggest blowout", f2(f.blowout.margin), `points. ${tn(year, f.blowout.ownerId)} beat ${tn(year, f.blowout.oppId)} ${f2(f.blowout.pts)} to ${f2(f.blowout.oppPts)} in week ${f.blowout.week}.`);
  if (f.closest)
    add("Closest game", f2(f.closest.margin), `points. ${tn(year, f.closest.ownerId)} edged ${tn(year, f.closest.oppId)} ${f2(f.closest.pts)} to ${f2(f.closest.oppPts)} in week ${f.closest.week}.`);
  if (f.topTeam) add("Top scoring team", f1(f.topTeam.pf), `points for ${f.topTeam.teamName} (${name(f.topTeam.ownerId)}), the most in the league.`, "gold");
  if (f.bestRecord) add("Best record", f.bestRecord.record, `${f.bestRecord.teamName} (${name(f.bestRecord.ownerId)}) had the top record in the standings.`);
  if (f.luckiest && f.unluckiest)
    add(
      "Luck",
      `${f.luckiest.luck > 0 ? "+" : ""}${f1(f.luckiest.luck)} wins`,
      `${f.luckiest.teamName} was the luckiest team. ${f.unluckiest.teamName} was the unluckiest at ${f1(f.unluckiest.luck)} wins.`,
    );
  if (f.mvp) add("Most valuable starter", f1(f.mvp.pts), `points from ${f.mvp.label} in ${f.mvp.weeks} starts for ${name(f.mvp.ownerId)}. Nobody got more from one player.`, "gold");
  if (f.draft) add("Best draft pick", `+${f1(f.draft.value)}`, `points above what nearby picks scored. ${name(f.draft.ownerId)} took ${f.draft.label} at pick ${f.draft.pick} (round ${f.draft.round}).`, "win");
  if (f.pickup) add("Best pickup", f1(f.pickup.pts), `points started from ${f.pickup.label}, added by ${name(f.pickup.ownerId)} in week ${f.pickup.week}.`);
  if (f.trade && f.trade.loserId)
    add("Biggest trade", `${f1(f.trade.margin)} points`, `${name(f.trade.winnerId)} won the trade with ${name(f.trade.loserId)} in week ${f.trade.week}. There were ${f.tradeCount} trades this season.`);
  if (f.regret) add("Lineup regret", f1(f.regret.gap), `points left on the bench by ${name(f.regret.ownerId)} in week ${f.regret.week}, the most of the season.`, "loss");
  if (s.complete && s.champion) {
    const t = teamIn(year, s.champion)!;
    const wins = run.games.filter((g) => g.won).length;
    add(
      "Champion",
      t.teamName,
      `${name(s.champion)} won it all at ${rec(t.wins, t.losses, t.ties)} with ${f1(t.pf)} points${run.games.length ? `, winning ${wins} playoff ${wins === 1 ? "game" : "games"}${run.bye ? " after a first round bye" : ""}` : ""}.`,
      "gold",
    );
  } else {
    add("The title", "Still open", "The playoffs are still being played. This reel is complete once a champion is crowned.", "gold");
  }
  return slides;
}

/* ---------- time capsule ---------- */
export type PredictionEntry = { ownerId: string; champion: string; lastPlace: string; topScorer: string; boldTake: string };
type RawPredictions = { seasons?: Record<string, { lockedAt?: string | null; entries?: PredictionEntry[] }>; _howTo?: string };

export type CapsuleScore = {
  entry: PredictionEntry;
  points: number;
  hits: { champion: boolean; lastPlace: boolean; topScorer: boolean };
};
export type CapsuleSeason = {
  year: string;
  lockedAt: string | null;
  entries: PredictionEntry[];
  status: "not started" | "in progress" | "complete";
  truth: { champion: string; lastPlace: string; topScorer: string } | null;
  scores: CapsuleScore[];
};

export function timeCapsule(): { howTo: string; seasons: CapsuleSeason[]; managers: { id: string; name: string }[] } {
  const raw: RawPredictions = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data/predictions.json"), "utf8"));
  const m = getModel();
  const seasons = Object.entries(raw.seasons ?? {})
    .sort(([a], [b]) => Number(a) - Number(b))
    .map(([year, v]): CapsuleSeason => {
      const entries = v.entries ?? [];
      const sv = m.seasons.find((x) => String(x.year) === year);
      const status: CapsuleSeason["status"] = !sv ? "not started" : sv.complete ? "complete" : "in progress";
      const lastTeam = sv ? sv.teams[sv.teams.length - 1] : null;
      const topScorer = sv ? topBy(sv.teams, (a, b) => b.pf - a.pf) : null;
      const truth =
        sv && sv.complete && sv.champion && lastTeam && topScorer
          ? { champion: sv.champion, lastPlace: lastTeam.ownerId, topScorer: topScorer.ownerId }
          : null;
      const scores = truth
        ? entries
            .map((entry) => {
              const hits = {
                champion: entry.champion === truth.champion,
                lastPlace: entry.lastPlace === truth.lastPlace,
                topScorer: entry.topScorer === truth.topScorer,
              };
              return { entry, hits, points: Object.values(hits).filter(Boolean).length };
            })
            .sort((a, b) => b.points - a.points)
        : [];
      return { year, lockedAt: v.lockedAt ?? null, entries, status, truth, scores };
    });
  return {
    howTo: raw._howTo ?? "",
    seasons,
    managers: Object.values(m.managers)
      .filter((x) => x.active)
      .map((x) => ({ id: x.id, name: x.name }))
      .sort((a, b) => a.name.localeCompare(b.name)),
  };
}
