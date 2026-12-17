// Game-level tests: the jinx index, buzzsaw losses, and the hot hand test.
// Built at build time. Every shuffle uses a seeded RNG so the numbers never change between builds.
import { getModel, season as seasonView } from "./league";
import { rosterWeeks, playerInfo } from "./analytics";

const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const r1 = (n: number) => Math.round(n * 10) / 10;

function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function shuffle<T>(xs: T[], r: () => number): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const SHUFFLES = 2000;

/** Regular-season head-to-head games with both scores, plus every team's score that week. */
type RegGame = { season: number; week: number; a: string; b: string; aPts: number; bPts: number };
function regularGames(): RegGame[] {
  return getModel()
    .games.filter((g) => g.kind === "regular" && (g.a.points > 0 || g.b.points > 0))
    .map((g) => ({ season: g.season, week: g.week, a: g.a.ownerId, b: g.b.ownerId, aPts: g.a.points, bPts: g.b.points }))
    .sort((x, y) => x.season - y.season || x.week - y.week);
}

/** Each team's regular-season weekly scores, by `${season}|${ownerId}`, in week order. */
function teamWeeks() {
  const out = new Map<string, { week: number; pts: number }[]>();
  for (const g of regularGames()) {
    for (const [id, pts] of [
      [g.a, g.aPts],
      [g.b, g.bPts],
    ] as const) {
      const k = `${g.season}|${id}`;
      out.set(k, [...(out.get(k) ?? []), { week: g.week, pts }]);
    }
  }
  for (const list of out.values()) list.sort((a, b) => a.week - b.week);
  return out;
}

/** A team's season average without one week, so a big week does not raise its own bar. */
function leaveOneOut(tw: Map<string, { week: number; pts: number }[]>, season: number, id: string, week: number) {
  const list = tw.get(`${season}|${id}`) ?? [];
  const rest = list.filter((x) => x.week !== week).map((x) => x.pts);
  return mean(rest);
}

/* ---------- jinx index ---------- */
export const BUZZSAW_TOP = 4; // your score was top 4 of 12 that week
export const BUZZSAW_OVER = 20; // and your opponent beat their own average by this much

export type JinxRow = { ownerId: string; games: number; index: number; chance: number; byYear: Record<number, { games: number; index: number }> };
export type Buzz = { season: number; week: number; ownerId: string; oppId: string; pts: number; oppPts: number; oppAvg: number; rank: number };

let jinxCache: { rows: JinxRow[]; buzzsaws: Buzz[]; dodges: Buzz[]; years: number[] } | null = null;
export function jinx() {
  if (jinxCache) return jinxCache;
  const games = regularGames();
  const tw = teamWeeks();
  // Residual: how far a score sat above or below that team's own average (leave-one-out).
  const resid = new Map<string, number>();
  for (const g of games) {
    resid.set(`${g.season}|${g.week}|${g.a}`, g.aPts - leaveOneOut(tw, g.season, g.a, g.week));
    resid.set(`${g.season}|${g.week}|${g.b}`, g.bPts - leaveOneOut(tw, g.season, g.b, g.week));
  }
  const faced = new Map<string, { season: number; r: number }[]>();
  for (const g of games) {
    faced.set(g.a, [...(faced.get(g.a) ?? []), { season: g.season, r: resid.get(`${g.season}|${g.week}|${g.b}`)! }]);
    faced.set(g.b, [...(faced.get(g.b) ?? []), { season: g.season, r: resid.get(`${g.season}|${g.week}|${g.a}`)! }]);
  }

  // Null model: random opponents each week. Shuffle the pairings within every week and recompute.
  const byWeek = new Map<string, string[]>();
  for (const g of games) byWeek.set(`${g.season}|${g.week}`, [...(byWeek.get(`${g.season}|${g.week}`) ?? []), g.a, g.b]);
  const observed = new Map([...faced].map(([id, xs]) => [id, mean(xs.map((x) => x.r))]));
  const asExtreme = new Map<string, number>();
  const r = rng(424242);
  for (let s = 0; s < SHUFFLES; s++) {
    const sum = new Map<string, number>();
    const n = new Map<string, number>();
    for (const [wk, ids] of byWeek) {
      const order = shuffle(ids, r);
      for (let i = 0; i + 1 < order.length; i += 2) {
        const [x, y] = [order[i], order[i + 1]];
        sum.set(x, (sum.get(x) ?? 0) + resid.get(`${wk}|${y}`)!);
        n.set(x, (n.get(x) ?? 0) + 1);
        sum.set(y, (sum.get(y) ?? 0) + resid.get(`${wk}|${x}`)!);
        n.set(y, (n.get(y) ?? 0) + 1);
      }
    }
    for (const [id, obs] of observed) {
      const sim = (sum.get(id) ?? 0) / (n.get(id) || 1);
      if (Math.abs(sim) >= Math.abs(obs)) asExtreme.set(id, (asExtreme.get(id) ?? 0) + 1);
    }
  }

  const rows: JinxRow[] = [...faced]
    .map(([id, xs]) => {
      const byYear: JinxRow["byYear"] = {};
      for (const y of [...new Set(xs.map((x) => x.season))]) {
        const ys = xs.filter((x) => x.season === y).map((x) => x.r);
        byYear[y] = { games: ys.length, index: r1(mean(ys)) };
      }
      return { ownerId: id, games: xs.length, index: r1(observed.get(id)!), chance: (asExtreme.get(id) ?? 0) / SHUFFLES, byYear };
    })
    .sort((a, b) => b.index - a.index);

  // Buzzsaw losses and lucky dodges.
  const weekScores = new Map<string, number[]>();
  for (const rw of rosterWeeks()) {
    const sv = seasonView(rw.season);
    if (rw.week >= sv.playoffStart || rw.points <= 0) continue;
    const k = `${rw.season}|${rw.week}`;
    weekScores.set(k, [...(weekScores.get(k) ?? []), rw.points]);
  }
  const rankIn = (season: number, week: number, pts: number) => 1 + (weekScores.get(`${season}|${week}`) ?? []).filter((x) => x > pts).length;
  const buzzsaws: Buzz[] = [];
  const dodges: Buzz[] = [];
  for (const g of games) {
    for (const [me, opp, mp, op] of [
      [g.a, g.b, g.aPts, g.bPts],
      [g.b, g.a, g.bPts, g.aPts],
    ] as const) {
      const oppAvg = leaveOneOut(tw, g.season, opp, g.week);
      const rank = rankIn(g.season, g.week, mp);
      const teams = (weekScores.get(`${g.season}|${g.week}`) ?? []).length;
      const row = { season: g.season, week: g.week, ownerId: me, oppId: opp, pts: mp, oppPts: op, oppAvg: r1(oppAvg), rank };
      if (mp < op && rank <= BUZZSAW_TOP && op - oppAvg >= BUZZSAW_OVER) buzzsaws.push(row);
      if (mp > op && rank > teams - BUZZSAW_TOP && oppAvg - op >= BUZZSAW_OVER) dodges.push(row);
    }
  }
  buzzsaws.sort((a, b) => b.pts - a.pts);
  dodges.sort((a, b) => a.pts - b.pts);
  const years = [...new Set(games.map((g) => g.season))];
  return (jinxCache = { rows, buzzsaws, dodges, years });
}

/* ---------- hot hand ---------- */
export const HOT_TEAM = 20; // a team week this far above its own average is "hot"
export const STREAK = 2; // wins in a row before a game counts as "on a streak"
export const HOT_PLAYER_SHARE = 0.1; // a player's best 10% of starts are "hot"
export const MIN_STARTS = 6;

export type Test = {
  key: "team" | "streak" | "player";
  observed: number; // the effect in the real order
  shuffled: number; // the average effect when week order is shuffled
  chance: number; // share of shuffles at least as large as the real effect
  n: number; // how many cases the effect is measured on
  base: number; // the comparison number, for the plain-English line
};

function pearson(xs: number[], ys: number[]) {
  const mx = mean(xs);
  const my = mean(ys);
  let sxy = 0, sxx = 0, syy = 0;
  for (let i = 0; i < xs.length; i++) {
    sxy += (xs[i] - mx) * (ys[i] - my);
    sxx += (xs[i] - mx) ** 2;
    syy += (ys[i] - my) ** 2;
  }
  return sxx && syy ? sxy / Math.sqrt(sxx * syy) : 0;
}

let hotCache: ReturnType<typeof buildHot> | null = null;
export function hotHand() {
  return (hotCache ??= buildHot());
}

function buildHot() {
  const tw = teamWeeks();
  const series = [...tw.entries()].map(([k, list]) => {
    const [season, ownerId] = k.split("|");
    const m = mean(list.map((x) => x.pts));
    return { season: Number(season), ownerId, res: list.map((x) => x.pts - m) };
  });

  // Test 1: does a hot week (20+ over your own average) carry into the next week?
  const teamEffect = (sets: number[][]) => {
    const after: number[] = [];
    const xs: number[] = [];
    const ys: number[] = [];
    for (const res of sets)
      for (let i = 0; i + 1 < res.length; i++) {
        xs.push(res[i]);
        ys.push(res[i + 1]);
        if (res[i] >= HOT_TEAM) after.push(res[i + 1]);
      }
    return { after: mean(after), n: after.length, corr: pearson(xs, ys) };
  };

  // Test 2: on a win streak, do teams win more than their scores say they should?
  // Expected win rate = share of the league a score would beat that week.
  const scoresByWeek = new Map<string, number[]>();
  for (const [k, list] of tw) {
    const season = k.split("|")[0];
    for (const x of list) scoresByWeek.set(`${season}|${x.week}`, [...(scoresByWeek.get(`${season}|${x.week}`) ?? []), x.pts]);
  }
  const games = regularGames();
  type GameRow = { win: number; exp: number };
  const gameRows = new Map<string, GameRow[]>(); // by team-season, week order
  for (const g of games) {
    for (const [me, mp, op] of [
      [g.a, g.aPts, g.bPts],
      [g.b, g.bPts, g.aPts],
    ] as const) {
      const all = scoresByWeek.get(`${g.season}|${g.week}`) ?? [];
      const others = all.length - 1;
      const beat = all.filter((x) => x < mp).length + (all.filter((x) => x === mp).length - 1) / 2;
      const k = `${g.season}|${me}`;
      gameRows.set(k, [...(gameRows.get(k) ?? []), { win: mp > op ? 1 : mp === op ? 0.5 : 0, exp: others > 0 ? beat / others : 0.5 }]);
    }
  }
  const streakEffect = (sets: GameRow[][]) => {
    const excess: number[] = [];
    for (const rows of sets)
      for (let i = STREAK; i < rows.length; i++) {
        if (rows.slice(i - STREAK, i).every((x) => x.win === 1)) excess.push(rows[i].win - rows[i].exp);
      }
    return { excess: mean(excess), n: excess.length };
  };

  // Test 3: after a player's best weeks, does he stay hot the next start?
  const starts = new Map<string, { week: number; pts: number }[]>();
  for (const rw of rosterWeeks()) {
    const sv = seasonView(rw.season);
    if (rw.week >= sv.playoffStart) continue;
    for (const pid of rw.starters) {
      const k = `${rw.season}|${pid}`;
      starts.set(k, [...(starts.get(k) ?? []), { week: rw.week, pts: rw.pp[pid] ?? 0 }]);
    }
  }
  const playerSeries: { pid: string; res: number[]; hotCut: number }[] = [];
  for (const [k, list] of starts) {
    if (list.length < MIN_STARTS) continue;
    const pos = playerInfo(k.split("|")[1]).pos;
    if (!["QB", "RB", "WR", "TE"].includes(pos)) continue;
    list.sort((a, b) => a.week - b.week);
    const m = mean(list.map((x) => x.pts));
    const res = list.map((x) => x.pts - m);
    const sorted = [...res].sort((a, b) => b - a);
    playerSeries.push({ pid: k.split("|")[1], res, hotCut: sorted[Math.max(0, Math.ceil(sorted.length * HOT_PLAYER_SHARE) - 1)] });
  }
  const playerEffect = (sets: { res: number[]; hotCut: number }[]) => {
    const after: number[] = [];
    for (const s of sets) for (let i = 0; i + 1 < s.res.length; i++) if (s.res[i] >= s.hotCut) after.push(s.res[i + 1]);
    return { after: mean(after), n: after.length };
  };

  const r = rng(777);
  const obsTeam = teamEffect(series.map((s) => s.res));
  const obsStreak = streakEffect([...gameRows.values()]);
  const obsPlayer = playerEffect(playerSeries);
  let tSum = 0, tHit = 0, cSum = 0, cHit = 0, sSum = 0, sHit = 0, pSum = 0, pHit = 0;
  for (let i = 0; i < SHUFFLES; i++) {
    const t = teamEffect(series.map((s) => shuffle(s.res, r)));
    tSum += t.after;
    if (t.after >= obsTeam.after) tHit++;
    cSum += t.corr;
    if (t.corr >= obsTeam.corr) cHit++;
    const st = streakEffect([...gameRows.values()].map((rows) => shuffle(rows, r)));
    sSum += st.excess;
    if (st.excess >= obsStreak.excess) sHit++;
    const p = playerEffect(playerSeries.map((s) => ({ res: shuffle(s.res, r), hotCut: s.hotCut })));
    pSum += p.after;
    if (p.after >= obsPlayer.after) pHit++;
  }

  const tests: Record<Test["key"], Test> = {
    team: { key: "team", observed: obsTeam.after, shuffled: tSum / SHUFFLES, chance: tHit / SHUFFLES, n: obsTeam.n, base: 0 },
    streak: { key: "streak", observed: obsStreak.excess, shuffled: sSum / SHUFFLES, chance: sHit / SHUFFLES, n: obsStreak.n, base: 0 },
    player: { key: "player", observed: obsPlayer.after, shuffled: pSum / SHUFFLES, chance: pHit / SHUFFLES, n: obsPlayer.n, base: 0 },
  };
  const correlation = { observed: obsTeam.corr, shuffled: cSum / SHUFFLES, chance: cHit / SHUFFLES };

  // Streakiest and steadiest managers: their own week-to-week correlation, all team-seasons pooled.
  const byOwner = new Map<string, number[][]>();
  for (const s of series) byOwner.set(s.ownerId, [...(byOwner.get(s.ownerId) ?? []), s.res]);
  const managers = [...byOwner]
    .map(([ownerId, sets]) => {
      const e = teamEffect(sets);
      return { ownerId, corr: e.corr, hotWeeks: e.n, after: e.after, seasons: sets.length };
    })
    .filter((m) => m.seasons >= 2)
    .sort((a, b) => b.corr - a.corr);

  return { tests, correlation, managers, teamSeasons: series.length, playerSeasons: playerSeries.length };
}
