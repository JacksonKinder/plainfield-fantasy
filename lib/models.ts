// Model pages: win probability added per starter (/wpa/[year]) and a walk-forward report card for the site's
// matchup win-chance model, Elo and title odds (/report-card). Everything runs at build time from the snapshot.
// Simulations use a seeded RNG so output is deterministic.
import { getModel, isLeagueGame, season as seasonView, type Game } from "./league";
import { rawSnapshot, playerInfo, rosterWeeks } from "./analytics";

/* eslint-disable @typescript-eslint/no-explicit-any */

/* ---------- shared helpers ---------- */
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const sd = (xs: number[]) => {
  const m = mean(xs);
  return xs.length ? Math.sqrt(mean(xs.map((x) => (x - m) ** 2))) : 0;
};
const result = (a: number, b: number): 0 | 0.5 | 1 => (a > b ? 1 : a === b ? 0.5 : 0);

// Normal CDF, copied from lib/series.ts (not exported there).
function phi(z: number) {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989423 * Math.exp((-z * z) / 2);
  const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return z > 0 ? 1 - p : p;
}

// Copied from lib/insights.ts.
function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------- win probability added ---------- */
export const WPA_ORDERS = 200;
export const SIGMA_MIN_WEEKS = 3;
const POS = new Set(["QB", "RB", "WR", "TE", "K", "DEF"]);

export type WpaStarter = { pid: string; slot: string; pos: string; points: number; mu: number; ownHistory: boolean; wpa: number };
export type WpaSide = { ownerId: string; rosterId: number; points: number; pregame: number; result: 0 | 0.5 | 1; starters: WpaStarter[] };
export type WpaGame = { season: number; week: number; kind: Game["kind"]; label: string | null; a: WpaSide; b: WpaSide };

type Slot = { pid: string; slot: string; pos: string; points: number };
const push = <T,>(m: Map<string, T[]>, k: string, v: T) => {
  const xs = m.get(k);
  if (xs) xs.push(v);
  else m.set(k, [v]);
};

/** Every scored week's slot-aligned lineups for one season, plus what the WPA model needs to price a starter. */
function seasonInputs(year: number) {
  const s = rawSnapshot().seasons.find((x: any) => Number(x.league.season) === year);
  const slots: string[] = s.league.roster_positions;
  const weeks = [...new Set(rosterWeeks().filter((r) => r.season === year).map((r) => r.week))].sort((a, b) => a - b);
  const lineups = new Map<number, Map<number, Slot[]>>();
  const posWeek = new Map<number, Map<string, number[]>>(); // week -> position -> starter points
  const posAll = new Map<string, number[]>();
  const history = new Map<string, { week: number; points: number }[]>(); // weeks a player counts toward his own average
  for (const week of weeks) {
    const byRoster = new Map<number, Slot[]>();
    const byPos = new Map<string, number[]>();
    for (const m of s.matchups[week] as any[]) {
      const started = new Set<string>();
      const line: Slot[] = [];
      (m.starters ?? []).forEach((pid: string, i: number) => {
        if (!pid || pid === "0") return;
        started.add(pid);
        const info = playerInfo(pid);
        const pos = POS.has(info.pos) ? info.pos : slots[i];
        const points = m.starters_points?.[i] ?? 0;
        line.push({ pid, slot: slots[i], pos, points });
        push(byPos, pos, points);
        push(posAll, pos, points);
      });
      byRoster.set(m.roster_id, line);
      // A bench week with zero points is almost always a bye or an injury, so it does not count toward his average.
      for (const [pid, pts] of Object.entries<number>(m.players_points ?? {}))
        if (started.has(pid) || pts !== 0) push(history, pid, { week, points: pts });
    }
    lineups.set(week, byRoster);
    posWeek.set(week, byPos);
  }
  // Spread of starters at a position from earlier weeks only. Until 3 weeks have been played, the first 3 weeks are used.
  const sigmaAt = (pos: string, week: number) => {
    const before = weeks.filter((w) => w < week);
    const use = before.length >= SIGMA_MIN_WEEKS ? before : weeks.slice(0, SIGMA_MIN_WEEKS);
    const xs = use.flatMap((w) => posWeek.get(w)?.get(pos) ?? []);
    return xs.length > 1 ? sd(xs) : sd(posAll.get(pos) ?? []);
  };
  const posAvgBefore = (pos: string, week: number) => {
    const earlier = weeks.filter((w) => w < week).flatMap((w) => posWeek.get(w)?.get(pos) ?? []);
    return earlier.length ? mean(earlier) : mean(posWeek.get(week)?.get(pos) ?? []);
  };
  const expected = (pid: string, pos: string, week: number) => {
    const own = (history.get(pid) ?? []).filter((h) => h.week < week);
    return own.length >= 2 ? { mu: mean(own.map((h) => h.points)), ownHistory: true } : { mu: posAvgBefore(pos, week), ownHistory: false };
  };
  return { lineups, sigmaAt, expected };
}

function gameWpa(g: Game, inp: ReturnType<typeof seasonInputs>): WpaGame {
  const week = inp.lineups.get(g.week)!;
  const priced = (side: 0 | 1, line: Slot[]) =>
    line.map((x) => ({ ...x, side, ...inp.expected(x.pid, x.pos, g.week), sigma: inp.sigmaAt(x.pos, g.week) }));
  const all = [...priced(0, week.get(g.a.rosterId) ?? []), ...priced(1, week.get(g.b.rosterId) ?? [])];
  const muA0 = all.filter((x) => x.side === 0).reduce((a, x) => a + x.mu, 0);
  const muB0 = all.filter((x) => x.side === 1).reduce((a, x) => a + x.mu, 0);
  const var0 = all.reduce((a, x) => a + x.sigma ** 2, 0);
  const pregame = phi((muA0 - muB0) / Math.sqrt(var0));
  const final = result(g.a.points, g.b.points);
  const wpa = all.map(() => 0);
  const rand = rng(g.season * 100000 + g.week * 1000 + Math.min(g.a.rosterId, g.b.rosterId));
  const order = all.map((_, i) => i);
  for (let k = 0; k < WPA_ORDERS; k++) {
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    let margin = 0, muA = muA0, muB = muB0, v = var0, left = all.length, p = pregame;
    for (const i of order) {
      const x = all[i];
      if (x.side === 0) {
        margin += x.points;
        muA -= x.mu;
      } else {
        margin -= x.points;
        muB -= x.mu;
      }
      v -= x.sigma ** 2;
      left--;
      // With every starter revealed the game is decided, so the last reveal lands exactly on the real result.
      const next = left === 0 ? final : phi((margin + muA - muB) / Math.sqrt(Math.max(v, 1e-9)));
      wpa[i] += x.side === 0 ? next - p : p - next;
      p = next;
    }
  }
  const side = (s: 0 | 1, gs: Game["a"]): WpaSide => ({
    ownerId: gs.ownerId,
    rosterId: gs.rosterId,
    points: gs.points,
    pregame: s === 0 ? pregame : 1 - pregame,
    result: s === 0 ? final : ((1 - final) as 0 | 0.5 | 1),
    starters: all
      .map((x, i) => ({ x, i }))
      .filter(({ x }) => x.side === s)
      .map(({ x, i }) => ({ pid: x.pid, slot: x.slot, pos: x.pos, points: x.points, mu: x.mu, ownHistory: x.ownHistory, wpa: wpa[i] / WPA_ORDERS })),
  });
  return { season: g.season, week: g.week, kind: g.kind, label: g.label, a: side(0, g.a), b: side(1, g.b) };
}

const wpaCache = new Map<number, WpaGame[]>();
/** Every league game of a season (regular season and title bracket, no consolation or placement games), priced starter by starter. */
export function wpaGames(year: number): WpaGame[] {
  const hit = wpaCache.get(year);
  if (hit) return hit;
  const inp = seasonInputs(year);
  const games = getModel()
    .games.filter((g) => g.season === year && isLeagueGame(g) && inp.lineups.has(g.week))
    .sort((a, b) => a.week - b.week || a.a.rosterId - b.a.rosterId)
    .map((g) => gameWpa(g, inp));
  wpaCache.set(year, games);
  return games;
}

export type WpaLine = { pid: string; ownerId: string; oppId: string; week: number; label: string | null; points: number; mu: number; wpa: number };
export type WpaTotal = { pid: string; owners: string[]; games: number; points: number; wpa: number };

export function wpaSeason(year: number, top = 10) {
  const games = wpaGames(year);
  const lines: WpaLine[] = games.flatMap((g) =>
    [
      [g.a, g.b],
      [g.b, g.a],
    ].flatMap(([me, opp]) => me.starters.map((x) => ({ pid: x.pid, ownerId: me.ownerId, oppId: opp.ownerId, week: g.week, label: g.label, points: x.points, mu: x.mu, wpa: x.wpa }))),
  );
  const byWpa = [...lines].sort((a, b) => b.wpa - a.wpa);
  const totals = new Map<string, WpaTotal>();
  const mvp = new Map<string, Map<string, WpaTotal>>();
  for (const l of lines) {
    const t = totals.get(l.pid) ?? { pid: l.pid, owners: [], games: 0, points: 0, wpa: 0 };
    if (!t.owners.includes(l.ownerId)) t.owners.push(l.ownerId);
    t.games++;
    t.points += l.points;
    t.wpa += l.wpa;
    totals.set(l.pid, t);
    const mine = mvp.get(l.ownerId) ?? new Map<string, WpaTotal>();
    const m = mine.get(l.pid) ?? { pid: l.pid, owners: [l.ownerId], games: 0, points: 0, wpa: 0 };
    m.games++;
    m.points += l.points;
    m.wpa += l.wpa;
    mine.set(l.pid, m);
    mvp.set(l.ownerId, mine);
  }
  return {
    games: games.length,
    best: byWpa.slice(0, top),
    worst: byWpa.slice(-top).reverse(),
    leaders: [...totals.values()].sort((a, b) => b.wpa - a.wpa).slice(0, 15),
    mvps: [...mvp.entries()]
      .map(([ownerId, m]) => ({ ownerId, ...[...m.values()].sort((a, b) => b.wpa - a.wpa)[0] }))
      .sort((a, b) => b.wpa - a.wpa),
    playoffs: games.filter((g) => g.kind === "playoff"),
  };
}

/* ---------- report card: walk-forward backtest ---------- */
export const BACKTEST_FROM = 4;
export const TITLE_SIMS = 20000;
export const GRADES: [string, number][] = [
  ["A", 0.2],
  ["B", 0.12],
  ["C", 0.06],
  ["D", 0],
];
export const grade = (skill: number) => GRADES.find(([, cut]) => skill >= cut)?.[0] ?? "F";

export type Pred = { season: number; week: number; kind: Game["kind"]; label: string | null; a: string; b: string; y: 0 | 0.5 | 1; model: number; elo: number; ppg: number };

function eloBeforeEachWeek() {
  // Same games, order, start (1500) and K (20) as eloHistory() in lib/series.ts, read before each week's games.
  const m = getModel();
  const games = m.games
    .filter((g) => {
      if (g.kind === "consolation") return false;
      const s = m.seasons.find((x) => x.year === g.season)!;
      return s.complete || (m.nflWeek > 0 ? g.week < m.nflWeek : g.week < s.latestWeek);
    })
    .sort((a, b) => a.season - b.season || a.week - b.week);
  const rating = new Map<string, number>();
  const get = (id: string) => rating.get(id) ?? 1500;
  const pre = new Map<string, number>(); // `${season}|${week}|${ownerId}`
  const slots = [...new Set(games.map((g) => g.season * 100 + g.week))];
  for (const slot of slots) {
    const gs = games.filter((g) => g.season * 100 + g.week === slot);
    for (const g of gs) for (const id of [g.a.ownerId, g.b.ownerId]) pre.set(`${g.season}|${g.week}|${id}`, get(id));
    for (const g of gs) {
      const a = get(g.a.ownerId), b = get(g.b.ownerId);
      const ea = 1 / (1 + 10 ** ((b - a) / 400));
      const sa = result(g.a.points, g.b.points);
      rating.set(g.a.ownerId, a + 20 * (sa - ea));
      rating.set(g.b.ownerId, b + 20 * (ea - sa));
    }
  }
  return pre;
}

let predCache: Pred[] | null = null;
/** One prediction per league game from week 4 on, each built only from what was known before that week. */
export function backtest(): Pred[] {
  if (predCache) return predCache;
  const m = getModel();
  const elo = eloBeforeEachWeek();
  const rws = rosterWeeks();
  const out: Pred[] = [];
  for (const g of m.games.filter((x) => isLeagueGame(x) && x.week >= BACKTEST_FROM)) {
    const s = seasonView(g.season);
    const key = `${g.season}|${g.week}|`;
    if (!elo.has(key + g.a.ownerId) || !elo.has(key + g.b.ownerId)) continue; // a week still being played
    const before = (id: string) =>
      rws
        .filter((r) => r.season === g.season && r.ownerId === id && r.week < g.week && r.week < s.playoffStart)
        .sort((a, b) => a.week - b.week)
        .map((r) => r.points);
    const pa = before(g.a.ownerId), pb = before(g.b.ownerId);
    const A = { m: 0.5 * mean(pa) + 0.5 * mean(pa.slice(-6)), sd: Math.max(18, sd(pa)) };
    const B = { m: 0.5 * mean(pb) + 0.5 * mean(pb.slice(-6)), sd: Math.max(18, sd(pb)) };
    const ea = elo.get(key + g.a.ownerId)!, eb = elo.get(key + g.b.ownerId)!;
    const ppgA = mean(pa), ppgB = mean(pb);
    out.push({
      season: g.season,
      week: g.week,
      kind: g.kind,
      label: g.label,
      a: g.a.ownerId,
      b: g.b.ownerId,
      y: result(g.a.points, g.b.points),
      model: phi((A.m - B.m) / Math.sqrt(A.sd ** 2 + B.sd ** 2)),
      elo: 1 / (1 + 10 ** (-(ea - eb) / 400)),
      ppg: ppgA > ppgB ? 1 : ppgA < ppgB ? 0 : 0.5,
    });
  }
  return (predCache = out.sort((a, b) => a.season - b.season || a.week - b.week));
}

export type Method = "model" | "elo" | "ppg";
export type Score = { games: number; accuracy: number; brier: number; logLoss: number | null; skill: number; grade: string };

export function score(preds: Pred[], k: Method): Score {
  const p = preds.map((x) => x[k]);
  const accuracy = mean(preds.map((x, i) => (p[i] > 0.5 ? x.y : p[i] < 0.5 ? 1 - x.y : 0.5)));
  const brier = mean(preds.map((x, i) => (p[i] - x.y) ** 2));
  const clamp = (v: number) => Math.min(1 - 1e-6, Math.max(1e-6, v));
  // A hard pick (100% or 0%) has no finite log loss when it misses, so the points-per-game rule gets none.
  const logLoss = k === "ppg" ? null : -mean(preds.map((x, i) => x.y * Math.log(clamp(p[i])) + (1 - x.y) * Math.log(1 - clamp(p[i]))));
  const skill = 1 - brier / 0.25;
  return { games: preds.length, accuracy, brier, logLoss, skill, grade: grade(skill) };
}

export const BINS = [0.5, 0.6, 0.7, 0.8, 0.9];
export type Bin = { lo: number; hi: number; games: number; predicted: number; actual: number };

/** Favorites grouped by how sure the model was: predicted chance versus how often they actually won. */
export function calibration(preds: Pred[], k: Exclude<Method, "ppg">): Bin[] {
  return BINS.map((lo, i) => {
    const hi = lo + 0.1;
    const inBin = preds
      .map((x) => ({ f: Math.max(x[k], 1 - x[k]), won: x[k] >= 0.5 ? x.y : 1 - x.y }))
      .filter((x) => x.f >= lo && (i === BINS.length - 1 ? x.f <= 1 : x.f < hi));
    return { lo, hi, games: inBin.length, predicted: mean(inBin.map((x) => x.f)), actual: mean(inBin.map((x) => x.won)) };
  });
}

/* ---------- report card: title odds at the start of the playoffs ---------- */
export type TitleRow = { ownerId: string; seed: number; title: number };
export type TitleCheck = { year: number; champion: string; rows: TitleRow[]; champChance: number; champRank: number };

/** The site's title-odds simulation (playoffOdds in lib/analytics.ts), rerun for a finished season with no playoff results known. */
export function titleOddsAtPlayoffs(year: number): TitleCheck {
  const s = seasonView(year);
  const regular = rosterWeeks().filter((r) => r.season === year && r.week < s.playoffStart);
  const params = new Map<string, { m: number; sd: number }>();
  for (const t of s.teams) {
    const pts = regular.filter((r) => r.ownerId === t.ownerId).sort((a, b) => a.week - b.week).map((r) => r.points);
    params.set(t.ownerId, { m: 0.5 * mean(pts) + 0.5 * mean(pts.slice(-6)), sd: Math.max(18, sd(pts)) });
  }
  const ownerOf = new Map(s.teams.map((t) => [t.rosterId, t.ownerId]));
  const raw = rawSnapshot().seasons.find((x: any) => Number(x.league.season) === year);
  // Placement games (third and fifth place) cannot change the champion, so only title-path games are simulated.
  const games: any[] = raw.winners.filter((g: any) => !g.p || g.p === 1).sort((a: any, b: any) => a.r - b.r || a.m - b.m);
  const rand = rng(20261215 + year);
  const normal = () => Math.sqrt(-2 * Math.log(rand() || 1e-9)) * Math.cos(2 * Math.PI * rand());
  const titles = new Map<string, number>();
  for (let i = 0; i < TITLE_SIMS; i++) {
    const res = new Map<number, { w: string; l: string }>();
    const who = (t: number, from: any) => (from ? (from.w != null ? res.get(from.w)!.w : res.get(from.l)!.l) : ownerOf.get(t)!);
    for (const g of games) {
      const a = who(g.t1, g.t1_from), b = who(g.t2, g.t2_from);
      const pa = params.get(a)!, pb = params.get(b)!;
      const bWins = pb.m + pb.sd * normal() > pa.m + pa.sd * normal();
      res.set(g.m, bWins ? { w: b, l: a } : { w: a, l: b });
      if (g.p === 1) {
        const w = bWins ? b : a;
        titles.set(w, (titles.get(w) ?? 0) + 1);
      }
    }
  }
  const rows = s.teams
    .filter((t) => t.madePlayoffs)
    .map((t) => ({ ownerId: t.ownerId, seed: t.rank, title: (titles.get(t.ownerId) ?? 0) / TITLE_SIMS }))
    .sort((a, b) => b.title - a.title);
  const champion = s.champion!;
  return { year, champion, rows, champChance: rows.find((r) => r.ownerId === champion)?.title ?? 0, champRank: rows.findIndex((r) => r.ownerId === champion) + 1 };
}

export function reportCard() {
  const preds = backtest();
  const years = [...new Set(preds.map((p) => p.season))];
  const methods: Method[] = ["model", "elo", "ppg"];
  const all = Object.fromEntries(methods.map((k) => [k, score(preds, k)])) as Record<Method, Score>;
  return {
    preds,
    overall: all,
    seasons: years.map((year) => {
      const ps = preds.filter((p) => p.season === year);
      return {
        year,
        complete: seasonView(year).complete,
        scores: Object.fromEntries(methods.map((k) => [k, score(ps, k)])) as Record<Method, Score>,
        calibration: calibration(ps, "model"),
      };
    }),
    calibration: { model: calibration(preds, "model"), elo: calibration(preds, "elo") },
    titles: getModel()
      .seasons.filter((s) => s.complete && s.champion)
      .map((s) => titleOddsAtPlayoffs(s.year)),
  };
}
