// Rivalry trophies and "this week in league history". Both come straight from the game results, nothing is stored.
import { getModel, isLeagueGame } from "./league";
import { pairHistory, pairs } from "./lists";

/* ---------- rivalry trophies ---------- */
const ADJ = ["Rusty", "Golden", "Cursed", "Dented", "Sacred", "Greasy", "Haunted", "Mighty", "Soggy", "Legendary", "Crooked", "Glorious", "Bruised", "Frozen", "Dusty", "Savage"];
const NOUN = ["Bucket", "Spatula", "Horseshoe", "Goblet", "Plunger", "Anvil", "Trombone", "Wrench", "Boot", "Lantern", "Ladle", "Cowbell", "Shovel", "Chalice", "Mallet", "Kettle"];

const hash = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
};

export const pairKey = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);

export type Trophy = {
  a: string;
  b: string;
  name: string;
  holder: string | null; // who has it now (null if every game was a tie)
  since: { season: number; week: number } | null;
  streak: number; // games the holder has won in a row
  changes: number; // how many times it changed hands
  longest: { id: string; games: number } | null;
  games: number;
};

/** Walk a pair's games oldest to newest: the winner of each game takes the trophy. Ties leave it where it is. */
export function reign(a: string, b: string) {
  const chrono = [...pairHistory(a, b).meetings].reverse();
  let holder: string | null = null;
  let since: Trophy["since"] = null;
  let streak = 0;
  let changes = 0;
  let longest: Trophy["longest"] = null;
  for (const m of chrono) {
    const w = m.aPts > m.bPts ? a : m.bPts > m.aPts ? b : null;
    if (!w) continue;
    if (w !== holder) {
      if (holder) changes++;
      holder = w;
      since = { season: m.season, week: m.week };
      streak = 1;
    } else streak++;
    if (!longest || streak > longest.games) longest = { id: w, games: streak };
  }
  return { holder, since, streak, changes, longest, games: chrono.length };
}

let cache: Map<string, Trophy> | null = null;

function build(): Map<string, Trophy> {
  const used = new Set<number>();
  const out = new Map<string, Trophy>();
  const keys = pairs().map(([a, b]) => pairKey(a, b)).sort();
  for (const key of keys) {
    const [a, b] = key.split("|");
    // A name for the pair: hashed from the pair, nudged forward if another pair already has it.
    let slot = hash(key) % (ADJ.length * NOUN.length);
    while (used.has(slot)) slot = (slot + 1) % (ADJ.length * NOUN.length);
    used.add(slot);
    out.set(key, { a, b, name: `The ${ADJ[Math.floor(slot / NOUN.length)]} ${NOUN[slot % NOUN.length]}`, ...reign(a, b) });
  }
  return out;
}

export function trophyOf(a: string, b: string): Trophy | undefined {
  cache ??= build();
  return cache.get(pairKey(a, b));
}

/** Trophies between managers who are both still in the league, most contested first. */
export function trophyCase(): Trophy[] {
  cache ??= build();
  const m = getModel().managers;
  return [...cache.values()].filter((t) => m[t.a]?.active && m[t.b]?.active).sort((x, y) => y.changes - x.changes || y.games - x.games);
}

/* ---------- this week in league history ---------- */
export type HistoryYear = {
  season: number;
  closest: { winner: string; loser: string; wPts: number; lPts: number };
  top: { id: string; pts: number };
  stage: string | null; // "Championship", "Semifinals" ... when the week was a playoff week that year
};

/** What happened in this same week of every earlier season: the closest game, the biggest score, the stage of the playoffs. */
export function thisWeekInHistory(): { week: number; years: HistoryYear[] } {
  const m = getModel();
  const week = m.nflWeek || m.current.latestWeek;
  const years: HistoryYear[] = [];
  for (const s of m.seasons) {
    if (s.year >= m.current.year || !s.complete) continue;
    const games = m.games.filter((g) => g.season === s.year && g.week === week && isLeagueGame(g) && (g.a.points > 0 || g.b.points > 0));
    if (!games.length) continue;
    const gap = (g: (typeof games)[number]) => Math.abs(g.a.points - g.b.points);
    const close = [...games].sort((x, y) => gap(x) - gap(y))[0];
    const aWon = close.a.points >= close.b.points;
    const sides = games.flatMap((g) => [g.a, g.b]).sort((x, y) => y.points - x.points);
    const stages = ["Championship", "Semifinals", "Quarterfinals", "Wild card"];
    const stage = stages.find((l) => games.some((g) => g.label === l)) ?? null;
    years.push({
      season: s.year,
      closest: { winner: (aWon ? close.a : close.b).ownerId, loser: (aWon ? close.b : close.a).ownerId, wPts: (aWon ? close.a : close.b).points, lPts: (aWon ? close.b : close.a).points },
      top: { id: sides[0].ownerId, pts: sides[0].points },
      stage,
    });
  }
  return { week, years: years.sort((x, y) => y.season - x.season) };
}
