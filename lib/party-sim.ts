// The all-time tournament simulator. Pure functions with no Node imports, so the page and the
// browser share one copy: the server runs the official bracket and the odds, the browser reruns it.

export type Entrant = {
  key: string; // `${year}-${ownerId}`
  year: number;
  ownerId: string;
  name: string;
  team: string;
  color: string;
  seed: number;
  avg: number; // adjusted points per week
  champ: boolean; // won the real title that season
  scores: number[]; // adjusted weekly scores, regular season
  weeks: number[]; // the real week each score came from
};

export type SimGame = {
  round: number; // 0 = round of 64 ... 5 = championship
  a: number | null; // seed of side A (null = bye slot)
  b: number | null;
  winner: number;
  bye: boolean;
  // One entry per game played. Championship series have up to three.
  legs: { aScore: number; aWeek: number; bScore: number; bWeek: number }[];
};

export const ROUND_NAMES = ["Round of 64", "Round of 32", "Sweet 16", "Elite 8", "Final Four", "Championship"];
export const BRACKET_SIZE = 64;

export function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Standard bracket order: 1 v 64, 32 v 33, 16 v 49 ... so the top seeds meet as late as possible. */
export function bracketOrder(size: number): number[] {
  let order = [1, 2];
  while (order.length < size) {
    const n = order.length * 2;
    order = order.flatMap((s) => [s, n + 1 - s]);
  }
  return order;
}

function draw(e: Entrant, r: () => number) {
  const i = Math.floor(r() * e.scores.length);
  return { score: e.scores[i], week: e.weeks[i] };
}

/** One game: each side draws one of its own real weekly scores. A tie redraws. */
function playLeg(a: Entrant, b: Entrant, r: () => number) {
  for (let tries = 0; tries < 50; tries++) {
    const x = draw(a, r);
    const y = draw(b, r);
    if (x.score !== y.score) return { aScore: x.score, aWeek: x.week, bScore: y.score, bWeek: y.week, aWins: x.score > y.score };
  }
  return { aScore: 0, aWeek: 0, bScore: 0, bWeek: 0, aWins: a.seed < b.seed };
}

/** Runs one full tournament. `bySeed[s]` is the entrant with seed s; seeds with no entrant are byes. */
export function simulate(bySeed: Record<number, Entrant>, seed: number): SimGame[] {
  const r = rng(seed);
  const games: SimGame[] = [];
  let alive: (number | null)[] = bracketOrder(BRACKET_SIZE).map((s) => (bySeed[s] ? s : null));
  let round = 0;
  while (alive.length > 1) {
    const next: (number | null)[] = [];
    for (let i = 0; i < alive.length; i += 2) {
      const a = alive[i];
      const b = alive[i + 1];
      if (a == null || b == null) {
        const w = (a ?? b) as number;
        games.push({ round, a, b, winner: w, bye: true, legs: [] });
        next.push(w);
        continue;
      }
      const A = bySeed[a];
      const B = bySeed[b];
      const final = round === ROUND_NAMES.length - 1;
      const need = final ? 2 : 1;
      let aw = 0;
      let bw = 0;
      const legs: SimGame["legs"] = [];
      while (aw < need && bw < need) {
        const g = playLeg(A, B, r);
        legs.push({ aScore: g.aScore, aWeek: g.aWeek, bScore: g.bScore, bWeek: g.bWeek });
        if (g.aWins) aw++;
        else bw++;
      }
      const w = aw > bw ? a : b;
      games.push({ round, a, b, winner: w, bye: false, legs });
      next.push(w);
    }
    alive = next;
    round++;
  }
  return games;
}
