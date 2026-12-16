// Weekly awards generator and rivalry-week trailers. Everything is written from templates over real numbers.
import { getModel, isLeagueGame, season as seasonView, manager, teamIn, type Game } from "./league";
import { lineups, pickups, playerInfo, rosterWeeks } from "./analytics";
import { pairHistory } from "./lists";
import { previews, teamParams } from "./series";

const f2 = (n: number) => n.toFixed(2);
const f1 = (n: number) => n.toFixed(1);
const name = (id: string) => manager(id).name;
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

/* ---------- weekly awards ---------- */
export const AWARD_KEYS = ["choke", "bench", "unlucky", "lucky", "waiver", "top"] as const;
export type AwardKey = (typeof AWARD_KEYS)[number];
export const AWARD_TITLES: Record<AwardKey, string> = {
  choke: "Choke of the week",
  bench: "Bench blunder",
  unlucky: "Unluckiest loss",
  lucky: "Luckiest win",
  waiver: "Waiver hero",
  top: "Top dog",
};

export type WeeklyAward = { key: AwardKey; title: string; who: string; headline: string; detail: string };
export type AwardWeek = { year: number; week: number; label: string; awards: WeeklyAward[] };

const lineupMemo = new Map<number, ReturnType<typeof lineups>>();
const lineupsFor = (year: number) => {
  if (!lineupMemo.has(year)) lineupMemo.set(year, lineups(year));
  return lineupMemo.get(year)!;
};
let pickupMemo: ReturnType<typeof pickups>["all"] | null = null;
const allPickups = () => (pickupMemo ??= pickups().all);

/** A week counts once it is finished: the whole season is done, or it is before the NFL week Sleeper reports. */
function isFinished(year: number, week: number) {
  const m = getModel();
  const s = seasonView(year);
  return s.complete || week < (m.nflWeek > 0 ? m.nflWeek : s.latestWeek);
}

export function weeklyAwards(year: number): AwardWeek[] {
  const m = getModel();
  const yearGames = m.games.filter((g) => g.season === year);
  const scored = yearGames.filter((g) => isLeagueGame(g) && isFinished(year, g.week));
  const weeks = [...new Set(scored.map((g) => g.week))].sort((a, b) => b - a);
  const rws = rosterWeeks().filter((r) => r.season === year);
  const lw = lineupsFor(year).weeks;
  const pk = allPickups().filter((p) => p.season === year);

  // Average points per team over every game before week w (season form).
  const form = (owner: string, w: number) => {
    const pts = yearGames
      .filter((g) => g.week < w && (g.a.ownerId === owner || g.b.ownerId === owner))
      .map((g) => (g.a.ownerId === owner ? g.a.points : g.b.points));
    return pts.length ? mean(pts) : null;
  };

  return weeks.map((w) => {
    const gs = scored.filter((g) => g.week === w);
    const label = gs.find((g) => g.label && g.label !== "Wild card")?.label ?? (gs.some((g) => g.label) ? "Wild card round" : "Regular season");
    const rows = gs.flatMap((g) => [
      { o: g.a.ownerId, pts: g.a.points, opp: g.b.ownerId, oppPts: g.b.points },
      { o: g.b.ownerId, pts: g.b.points, opp: g.a.ownerId, oppPts: g.a.points },
    ]);
    const winners = rows.filter((r) => r.pts > r.oppPts);
    const losers = rows.filter((r) => r.pts < r.oppPts);
    const awards: WeeklyAward[] = [];
    const add = (key: AwardKey, who: string, headline: string, detail: string) =>
      awards.push({ key, title: AWARD_TITLES[key], who, headline: `Week ${w}: ${headline}`, detail });

    // Choke: the biggest favorite by season form who lost; else the biggest drop below own average in a loss.
    const fav = losers
      .map((r) => ({ r, own: form(r.o, w), other: form(r.opp, w) }))
      .filter((x): x is { r: (typeof losers)[number]; own: number; other: number } => x.own != null && x.other != null && x.own > x.other)
      .sort((a, b) => b.own - b.other - (a.own - a.other))[0];
    if (fav) {
      add(
        "choke",
        fav.r.o,
        `${name(fav.r.o)} was the favorite and lost to ${name(fav.r.opp)}`,
        `Averaged ${f1(fav.own)} a game coming in against ${f1(fav.other)} for ${name(fav.r.opp)}, then lost ${f2(fav.r.pts)} to ${f2(fav.r.oppPts)}.`,
      );
    } else {
      const drop = losers
        .map((r) => ({ r, own: form(r.o, w) }))
        .filter((x): x is { r: (typeof losers)[number]; own: number } => x.own != null && x.own > x.r.pts)
        .sort((a, b) => b.own - b.r.pts - (a.own - a.r.pts))[0];
      if (drop)
        add(
          "choke",
          drop.r.o,
          `${name(drop.r.o)} scored ${f1(drop.own - drop.r.pts)} below their average and lost`,
          `Scored ${f2(drop.r.pts)} against a ${f1(drop.own)} average and lost to ${name(drop.r.opp)} ${f2(drop.r.oppPts)} to ${f2(drop.r.pts)}.`,
        );
    }

    // Bench blunder: most points left on the bench by a team that lost (regular season only, where lineups are graded).
    const lostOwners = new Set(losers.map((r) => r.o));
    const blunder = lw.filter((x) => x.week === w && lostOwners.has(x.ownerId) && x.gap > 0).sort((a, b) => b.gap - a.gap)[0];
    if (blunder) {
      const r = losers.find((x) => x.o === blunder.ownerId)!;
      add(
        "bench",
        blunder.ownerId,
        `${name(blunder.ownerId)} left ${f1(blunder.gap)} points on the bench and lost by ${f1(r.oppPts - r.pts)}`,
        blunder.benchedStars.length ? `Best lineup would have started: ${blunder.benchedStars.slice(0, 3).join(", ")}.` : `Best lineup was worth ${f2(blunder.best)}.`,
      );
    }

    // Unluckiest loss and luckiest win.
    const bad = [...losers].sort((a, b) => b.pts - a.pts)[0];
    if (bad) add("unlucky", bad.o, `${f2(bad.pts)} points and still lost`, `${name(bad.o)} fell to ${name(bad.opp)} ${f2(bad.oppPts)} to ${f2(bad.pts)}.`);
    const lucky = [...winners].sort((a, b) => a.pts - b.pts)[0];
    if (lucky) add("lucky", lucky.o, `${name(lucky.o)} won with only ${f2(lucky.pts)} points`, `Beat ${name(lucky.opp)}, who scored ${f2(lucky.oppPts)}.`);

    // Waiver hero: most points from a started player the team picked up earlier that season.
    let hero: { o: string; pid: string; pts: number } | null = null;
    for (const r of rows) {
      const rw = rws.find((x) => x.week === w && x.ownerId === r.o);
      if (!rw) continue;
      for (const pid of rw.starters) {
        if (!pk.some((p) => p.ownerId === r.o && p.pid === pid && p.week <= w)) continue;
        const pts = rw.pp[pid] ?? 0;
        if (!hero || pts > hero.pts) hero = { o: r.o, pid, pts };
      }
    }
    if (hero) {
      const p = playerInfo(hero.pid);
      add("waiver", hero.o, `${name(hero.o)}'s pickup ${p.name} scored ${f1(hero.pts)}`, `${p.name} (${p.pos}) started for ${name(hero.o)} after being picked up this season.`);
    }

    // Top dog: the high score of the week.
    const top = [...rows].sort((a, b) => b.pts - a.pts)[0];
    if (top) add("top", top.o, `${name(top.o)} drops ${f2(top.pts)}, the high score`, `${top.pts > top.oppPts ? "Beat" : top.pts === top.oppPts ? "Tied" : "Lost to"} ${name(top.opp)} ${f2(top.pts)} to ${f2(top.oppPts)}.`);

    const order = AWARD_KEYS as readonly string[];
    awards.sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key));
    return { year, week: w, label, awards };
  });
}

/* ---------- season tally ---------- */
export type TallyRow = { key: AwardKey; title: string; count: number; winners: string[]; board: { ownerId: string; count: number }[] };

export function awardTally(year: number): TallyRow[] {
  const weeks = weeklyAwards(year);
  return AWARD_KEYS.map((key) => {
    const counts = new Map<string, number>();
    for (const w of weeks) for (const a of w.awards) if (a.key === key) counts.set(a.who, (counts.get(a.who) ?? 0) + 1);
    const board = [...counts.entries()].map(([ownerId, count]) => ({ ownerId, count })).sort((a, b) => b.count - a.count || name(a.ownerId).localeCompare(name(b.ownerId)));
    const count = board[0]?.count ?? 0;
    return { key, title: AWARD_TITLES[key], count, winners: board.filter((b) => b.count === count && count > 0).map((b) => b.ownerId), board };
  });
}

/* ---------- ceremony ---------- */
export type CeremonyWinner = { id: string; name: string; color: string; avatar: string | null };
export type CeremonyItem = { title: string; group: string; winners: CeremonyWinner[]; text: string };

const winnerOf = (id: string): CeremonyWinner => {
  const mg = manager(id);
  return { id, name: mg.name, color: mg.color, avatar: mg.avatar ? `https://sleepercdn.com/avatars/thumbs/${mg.avatar}` : null };
};

export function ceremonyItems(year: number, seasonAwards: { title: string; who: string; text: string }[]): CeremonyItem[] {
  const out: CeremonyItem[] = seasonAwards.map((a) => ({ title: a.title, group: "Season award", winners: [winnerOf(a.who)], text: a.text }));
  for (const t of awardTally(year)) {
    if (!t.winners.length) continue;
    out.push({
      title: `Most ${t.title.toLowerCase()} awards`,
      group: "Weekly award tally",
      winners: t.winners.map(winnerOf),
      text: `${t.count} ${t.count === 1 ? "week" : "weeks"}${t.winners.length > 1 ? ", tied" : ""}`,
    });
  }
  return out;
}

/* ---------- rivalry trailers ---------- */
function phi(z: number) {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989423 * Math.exp((-z * z) / 2);
  const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return z > 0 ? 1 - p : p;
}

export type TrailerSide = {
  id: string;
  name: string;
  team: string;
  color: string;
  avatar: string | null;
  seriesWins: number;
  form: number | null; // average of the last 3 games before this week
  winChance: number | null; // normal model on season mean and spread
  score: number | null; // only when played
};
export type TrailerGame = {
  year: number;
  week: number;
  label: string;
  played: boolean;
  tagline: string;
  meetings: number;
  ties: number;
  last: { text: string } | null;
  biggestA: string | null; // biggest win for side a
  biggestB: string | null;
  a: TrailerSide;
  b: TrailerSide;
  winner: string | null;
};

let previewMemo: ReturnType<typeof previews> | null = null;
const preview = () => (previewMemo ??= previews());

/** The weeks that get a trailer: every playoff week of every season, plus the current week. */
export function trailerWeeks(): { year: number; week: number; label: string; current: boolean }[] {
  const m = getModel();
  const pv = preview();
  const cw = pv.week;
  const out: { year: number; week: number; label: string; current: boolean }[] = [];
  for (const s of m.seasons) {
    const pg = m.games.filter((g) => g.season === s.year && g.kind === "playoff");
    const weeks = new Map<number, string>();
    for (const wk of new Set(pg.map((g) => g.week))) {
      const ls = pg.filter((g) => g.week === wk).map((g) => g.label);
      weeks.set(wk, ls.find((l) => l === "Championship") ?? ls.find((l) => l === "Semifinals") ?? "Wild card round");
    }
    if (s.year === m.current.year && !weeks.has(cw) && pv.games.length) weeks.set(cw, pv.games[0]?.label ?? "This week");
    for (const [week, label] of [...weeks.entries()].sort((a, b) => b[0] - a[0]))
      out.push({ year: s.year, week, label, current: s.year === m.current.year && week === cw });
  }
  return out;
}

type Pairing = { a: string; b: string; label: string; played: boolean; aPts: number | null; bPts: number | null };

function pairingsFor(year: number, week: number): Pairing[] {
  const m = getModel();
  const finished = isFinished(year, week);
  const fromGames = m.games
    .filter((g: Game) => g.season === year && g.week === week && isLeagueGame(g))
    .map((g) => ({ a: g.a.ownerId, b: g.b.ownerId, label: g.label ?? "Regular season", played: finished, aPts: finished ? g.a.points : null, bPts: finished ? g.b.points : null }));
  if (finished || year !== m.current.year) return fromGames;
  const pv = preview();
  if (pv.week === week && pv.games.length)
    return pv.games.map((g) => ({ a: g.a, b: g.b, label: g.label, played: false, aPts: null, bPts: null }));
  return fromGames;
}

function formBefore(year: number, week: number, owner: string) {
  const pts = getModel()
    .games.filter((g) => g.season === year && g.week < week && (g.a.ownerId === owner || g.b.ownerId === owner))
    .sort((x, y) => y.week - x.week)
    .slice(0, 3)
    .map((g) => (g.a.ownerId === owner ? g.a.points : g.b.points));
  return pts.length ? mean(pts) : null;
}

export function trailerGames(year: number, week: number): TrailerGame[] {
  const params = teamParams(year);
  return pairingsFor(year, week).map((p) => {
    // Series history is everything before this game, so a played game does not spoil its own trailer.
    const h = pairHistory(p.a, p.b);
    const before = h.meetings.filter((x) => x.season < year || (x.season === year && x.week < week));
    const aWins = before.filter((x) => x.aPts > x.bPts).length;
    const bWins = before.filter((x) => x.aPts < x.bPts).length;
    const ties = before.length - aWins - bWins;
    const winsFor = (side: "a" | "b") => {
      const mine = before.filter((x) => (side === "a" ? x.aPts > x.bPts : x.bPts > x.aPts)).sort((x, y) => Math.abs(y.aPts - y.bPts) - Math.abs(x.aPts - x.bPts))[0];
      return mine ? `${f2(Math.max(mine.aPts, mine.bPts))} to ${f2(Math.min(mine.aPts, mine.bPts))} in ${mine.season}, week ${mine.week}` : null;
    };
    const lastM = before[0];
    const last = lastM
      ? { text: `${lastM.season} week ${lastM.week}: ${name(lastM.aPts > lastM.bPts ? p.a : lastM.aPts < lastM.bPts ? p.b : p.a)} ${lastM.aPts === lastM.bPts ? "tied" : "won"} ${f2(Math.max(lastM.aPts, lastM.bPts))} to ${f2(Math.min(lastM.aPts, lastM.bPts))}` }
      : null;

    const A = params.get(p.a), B = params.get(p.b);
    const winA = A && B ? phi((A.m - B.m) / Math.sqrt(A.sd ** 2 + B.sd ** 2)) : null;
    const side = (id: string, wins: number, wc: number | null, score: number | null): TrailerSide => {
      const mg = manager(id);
      return {
        id,
        name: mg.name,
        team: teamIn(year, id)?.teamName ?? mg.name,
        color: mg.color,
        avatar: mg.avatar ? `https://sleepercdn.com/avatars/thumbs/${mg.avatar}` : null,
        seriesWins: wins,
        form: formBefore(year, week, id),
        winChance: wc,
        score,
      };
    };

    const lead = aWins >= bWins ? p.a : p.b;
    const trail = lead === p.a ? p.b : p.a;
    const hi = Math.max(aWins, bWins), lo = Math.min(aWins, bWins);
    const tagline =
      before.length === 0
        ? "Two managers. No history. One first impression."
        : hi === lo
          ? `All square at ${hi}-${lo}${ties ? `-${ties}` : ""}. Someone has to blink.`
          : hi >= 3 && lo === 0
            ? `${name(lead)} has never lost to ${name(trail)}. ${hi}-0 and counting.`
            : `${name(lead)} leads ${hi}-${lo}. ${name(trail)} wants one back.`;
    const winner = p.played && p.aPts != null && p.bPts != null && p.aPts !== p.bPts ? (p.aPts > p.bPts ? p.a : p.b) : null;

    return {
      year,
      week,
      label: p.label,
      played: p.played,
      tagline,
      meetings: before.length,
      ties,
      last,
      biggestA: winsFor("a"),
      biggestB: winsFor("b"),
      a: side(p.a, aWins, winA, p.aPts),
      b: side(p.b, bWins, winA == null ? null : 1 - winA, p.bPts),
      winner,
    };
  });
}
