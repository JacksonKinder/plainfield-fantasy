// Interactive labs: regret machine, lineup lab, parallel league, playoff path.
// Everything here runs at build time; the client labs get slim, rounded payloads.
import { getModel, isFinalWeek, isLeagueGame, manager, season, type SeasonView } from "./league";
import { playerInfo, rawSnapshot, rosterWeeks } from "./analytics";
import { SCENARIOS, whatIfScoring } from "./series";
import {
  DEFAULTS,
  bestFill,
  canFill,
  liveSlots,
  median,
  simulate,
  type LabTeamWeek,
  type LabYear,
  type Pl,
  type SeasonSim,
} from "../components/LabCore";

/* eslint-disable @typescript-eslint/no-explicit-any */
const r1 = (n: number) => Math.round(n * 10) / 10;
const r2 = (n: number) => Math.round(n * 100) / 100;

/* ---------- raw weekly lineups (slot-aligned) ---------- */
type RawTW = { starters: string[]; pp: Record<string, number>; players: string[]; points: number };
const rawCache = new Map<number, Map<string, RawTW>>();
function rawWeeks(year: number): Map<string, RawTW> {
  const hit = rawCache.get(year);
  if (hit) return hit;
  const out = new Map<string, RawTW>();
  const s = rawSnapshot().seasons.find((x: any) => Number(x.league.season) === year);
  for (const [wk, list] of Object.entries<any[]>(s.matchups)) {
    if (!list.some((m) => m.points > 0) || !isFinalWeek(year, Number(wk))) continue;
    for (const m of list)
      out.set(`${wk}|${m.roster_id}`, {
        starters: (m.starters ?? []).map((x: string) => (x && x !== "0" ? x : "")),
        pp: m.players_points ?? {},
        players: m.players ?? [],
        points: r2(m.points ?? 0),
      });
  }
  rawCache.set(year, out);
  return out;
}

/* ---------- lineup lab payload ---------- */
const labCache = new Map<number, LabYear>();
export function labYear(year: number): LabYear {
  const hit = labCache.get(year);
  if (hit) return hit;
  const s = season(year);
  const m = getModel();
  const slots = liveSlots(s.rosterPositions);
  const raw = rawWeeks(year);
  const idx = new Map(s.teams.map((t, i) => [t.rosterId, i]));
  const pl: LabYear["pl"] = {};
  const note = (pid: string) => {
    if (pl[pid]) return;
    const p = playerInfo(pid);
    pl[pid] = [p.name, p.pos];
  };
  const opp = new Map<string, number>();
  for (const g of m.games.filter((x) => x.season === year)) {
    opp.set(`${g.week}|${g.a.rosterId}`, idx.get(g.b.rosterId) ?? -1);
    opp.set(`${g.week}|${g.b.rosterId}`, idx.get(g.a.rosterId) ?? -1);
  }
  const weeks: LabYear["weeks"] = {};
  // Sleeper keeps scoring after the league ends (NFL week 18); only weeks with league games belong in the lab.
  const lastGameWeek = Math.max(0, ...m.games.filter((x) => x.season === year).map((x) => x.week));
  const weekNums = [...new Set([...raw.keys()].map((k) => Number(k.split("|")[0])))].filter((w) => w <= lastGameWeek).sort((a, b) => a - b);
  for (const wk of weekNums) {
    weeks[wk] = s.teams.map((t): LabTeamWeek | null => {
      const r = raw.get(`${wk}|${t.rosterId}`);
      if (!r) return null;
      const players = [...new Set([...r.players, ...r.starters.filter(Boolean)])];
      players.forEach(note);
      return {
        s: slots.map((_, i) => r.starters[i] ?? ""),
        p: players.map((pid) => [pid, r1(r.pp[pid] ?? 0)] as [string, number]),
        t: r.points,
        o: opp.get(`${wk}|${t.rosterId}`) ?? -1,
      };
    });
  }
  const out: LabYear = {
    year,
    hasMedian: s.hasMedian,
    playoffStart: s.playoffStart,
    slots,
    teams: s.teams.map((t) => ({ id: t.ownerId, name: manager(t.ownerId).name, team: t.teamName })),
    pl,
    weeks,
    initial: { team: 0, week: weekNums[weekNums.length - 1] ?? 1 },
  };
  labCache.set(year, out);
  return out;
}

/* ---------- regret machine ---------- */
export type Swap = { inName: string; inPos: string; inPts: number; outName: string; outPos: string; outPts: number };
export type RegretRow = {
  year: number;
  week: number;
  ownerId: string;
  teamIndex: number;
  kind: "Regular season" | "Playoff" | "Median game";
  opp: string | null; // owner id, null for the median game
  oppPts: number; // opponent score, or the week's median
  actual: number;
  newTotal: number;
  wonBy: number;
  lostBy: number;
  swaps: Swap[];
  wholeLineup: boolean; // true when the fix needs the full best lineup rather than a few swaps
};
export type RegretBoardRow = {
  ownerId: string;
  teamName: string;
  left: number; // points left on the bench, regular season
  headToHead: number; // losses that were wins, regular season and playoffs
  median: number; // median-game losses that were wins
};

type Cand = Pl & { name: string };

function pickSwaps(slots: string[], starters: Cand[], bench: Cand[], okTotal: (delta: number) => boolean, best: (Cand | null)[]) {
  const nS = starters.length;
  const nB = bench.length;
  const subsets = (n: number, k: number): number[][] => {
    const out: number[][] = [];
    const rec = (start: number, cur: number[]) => {
      if (cur.length === k) return void out.push([...cur]);
      for (let i = start; i < n; i++) rec(i + 1, [...cur, i]);
    };
    rec(0, []);
    return out;
  };
  for (let k = 1; k <= Math.min(4, nS, nB); k++) {
    let found: { outs: Cand[]; ins: Cand[]; delta: number } | null = null;
    for (const so of subsets(nS, k)) {
      const outs = so.map((i) => starters[i]);
      const keep = starters.filter((_, i) => !so.includes(i));
      for (const si of subsets(nB, k)) {
        const ins = si.map((i) => bench[i]);
        const delta = ins.reduce((a, x) => a + x.pts, 0) - outs.reduce((a, x) => a + x.pts, 0);
        if (!okTotal(delta) || (found && delta <= found.delta)) continue;
        if (!canFill(slots, [...keep, ...ins].map((x) => x.pos))) continue;
        found = { outs, ins, delta };
      }
    }
    if (found) return { ...found, whole: false };
  }
  const startedIds = new Set(starters.map((x) => x.pid));
  const bestIds = new Set(best.filter(Boolean).map((x) => x!.pid));
  const outs = starters.filter((x) => !bestIds.has(x.pid));
  const ins = best.filter((x): x is Cand => !!x && !startedIds.has(x.pid));
  const delta = ins.reduce((a, x) => a + x.pts, 0) - outs.reduce((a, x) => a + x.pts, 0);
  return { outs, ins, delta, whole: true };
}

function pairSwaps(outs: Cand[], ins: Cand[]): Swap[] {
  const left = [...outs].sort((a, b) => a.pts - b.pts);
  const flexOk = (pos: string) => ["RB", "WR", "TE"].includes(pos);
  return [...ins]
    .sort((a, b) => b.pts - a.pts)
    .map((x) => {
      const i =
        left.findIndex((o) => o.pos === x.pos) >= 0
          ? left.findIndex((o) => o.pos === x.pos)
          : left.findIndex((o) => flexOk(o.pos) && flexOk(x.pos)) >= 0
            ? left.findIndex((o) => flexOk(o.pos) && flexOk(x.pos))
            : 0;
      const o = left.splice(i, 1)[0];
      return {
        inName: x.name,
        inPos: x.pos,
        inPts: r1(x.pts),
        outName: o?.name ?? "an empty slot",
        outPos: o?.pos ?? "",
        outPts: r1(o?.pts ?? 0),
      };
    });
}

const regretCache = new Map<number, { rows: RegretRow[]; board: RegretBoardRow[] }>();
export function regretYear(year: number) {
  const hit = regretCache.get(year);
  if (hit) return hit;
  const s = season(year);
  const m = getModel();
  const slots = liveSlots(s.rosterPositions);
  const raw = rawWeeks(year);
  const rows: RegretRow[] = [];
  const left = new Map<string, number>();
  const cand = (pid: string, pp: Record<string, number>): Cand => {
    const p = playerInfo(pid);
    return { pid, pos: p.pos, pts: pp[pid] ?? 0, name: p.name };
  };
  const evalTeamWeek = (week: number, rosterId: number) => {
    const r = raw.get(`${week}|${rosterId}`)!;
    const pool = [...new Set([...r.players, ...r.starters.filter(Boolean)])].map((pid) => cand(pid, r.pp));
    const starters = r.starters.filter(Boolean).map((pid) => cand(pid, r.pp));
    const best = bestFill(slots, pool) as (Cand | null)[];
    const bestTotal = best.reduce((a, x) => a + (x?.pts ?? 0), 0);
    const startedTotal = starters.reduce((a, x) => a + x.pts, 0);
    const startedIds = new Set(starters.map((x) => x.pid));
    const bench = pool.filter((x) => !startedIds.has(x.pid));
    return { r, best, bestTotal, startedTotal, starters, bench };
  };
  const emit = (
    t: SeasonView["teams"][number],
    week: number,
    kind: RegretRow["kind"],
    opp: string | null,
    oppPts: number,
    ev: ReturnType<typeof evalTeamWeek>,
    ok: (newTotal: number) => boolean,
    margin: (newTotal: number) => number,
  ) => {
    if (ev.bestTotal - ev.startedTotal < 0.01) return;
    if (!ok(ev.r.points + ev.bestTotal - ev.startedTotal)) return;
    const pick = pickSwaps(slots, ev.starters, ev.bench, (d) => ok(ev.r.points + d), ev.best);
    const newTotal = r2(ev.r.points + pick.delta);
    rows.push({
      year,
      week,
      ownerId: t.ownerId,
      teamIndex: s.teams.indexOf(t),
      kind,
      opp,
      oppPts: r2(oppPts),
      actual: ev.r.points,
      newTotal,
      wonBy: r2(margin(newTotal)),
      lostBy: r2(oppPts - ev.r.points),
      swaps: pairSwaps(pick.outs, pick.ins),
      wholeLineup: pick.whole,
    });
  };

  // Head-to-head losses, regular season and real playoff games.
  for (const g of m.games.filter((x) => x.season === year && isLeagueGame(x))) {
    for (const [me, them] of [[g.a, g.b], [g.b, g.a]] as const) {
      if (me.points >= them.points) continue;
      const t = s.teams.find((x) => x.rosterId === me.rosterId)!;
      emit(t, g.week, g.kind === "playoff" ? "Playoff" : "Regular season", them.ownerId, them.points, evalTeamWeek(g.week, me.rosterId), (n) => n > them.points, (n) => n - them.points);
    }
  }
  // Median-game losses (the weekly game against the league median).
  if (s.hasMedian) {
    for (const week of [...new Set(m.games.filter((x) => x.season === year && x.kind === "regular").map((x) => x.week))]) {
      const scores = s.teams.map((t) => raw.get(`${week}|${t.rosterId}`)?.points ?? 0);
      const med = median(scores);
      s.teams.forEach((t, i) => {
        if (scores[i] >= med) return;
        const withNew = (n: number) => median(scores.map((x, j) => (j === i ? n : x)));
        emit(t, week, "Median game", null, med, evalTeamWeek(week, t.rosterId), (n) => n > withNew(n), (n) => n - withNew(n));
      });
    }
  }
  // Points left on the bench: regular season only, so it matches the lineup efficiency page.
  for (const g of m.games.filter((x) => x.season === year && x.kind === "regular")) {
    for (const me of [g.a, g.b]) {
      const ev = evalTeamWeek(g.week, me.rosterId);
      left.set(me.ownerId, (left.get(me.ownerId) ?? 0) + Math.max(0, ev.bestTotal - ev.startedTotal));
    }
  }
  rows.sort((a, b) => a.week - b.week || b.wonBy - a.wonBy);
  const board: RegretBoardRow[] = s.teams.map((t) => ({
    ownerId: t.ownerId,
    teamName: t.teamName,
    left: r1(left.get(t.ownerId) ?? 0),
    headToHead: rows.filter((x) => x.ownerId === t.ownerId && x.kind !== "Median game").length,
    median: rows.filter((x) => x.ownerId === t.ownerId && x.kind === "Median game").length,
  }));
  board.sort((a, b) => b.headToHead + b.median - (a.headToHead + a.median) || b.left - a.left);
  const out = { rows, board };
  regretCache.set(year, out);
  return out;
}

/** Where the replay should open: the team and week with the most bench regret in the season. */
export function replayStart(year: number) {
  const { rows } = regretYear(year);
  const lab = labYear(year);
  if (!rows.length) return lab.initial;
  const top = [...rows].sort((a, b) => b.wonBy - a.wonBy)[0];
  return { team: top.teamIndex, week: top.week };
}

/* ---------- parallel league ---------- */
export type ParallelData = { seasons: SeasonSim[]; names: Record<string, string> };

let parallelCache: ParallelData | null = null;
export function parallelData(): ParallelData {
  if (parallelCache) return parallelCache;
  const m = getModel();
  const rws = rosterWeeks();
  const seasons: SeasonSim[] = m.seasons
    .filter((s) => s.complete)
    .map((s) => {
      const idx = new Map(s.teams.map((t, i) => [t.rosterId, i]));
      const last = s.playoffStart + 2;
      const pts = Array.from({ length: last }, () => s.teams.map(() => 0));
      for (const r of rws) if (r.season === s.year && r.week <= last) pts[r.week - 1][idx.get(r.rosterId)!] = r2(r.points);
      return {
        year: s.year,
        hasMedian: s.hasMedian,
        playoffStart: s.playoffStart,
        teams: s.teams.map((t) => t.ownerId),
        pts,
        games: m.games
          .filter((g) => g.season === s.year && g.kind === "regular")
          .map((g) => [g.week, idx.get(g.a.rosterId)!, idx.get(g.b.rosterId)!] as [number, number, number]),
        real: s.teams.map((t) => [t.wins, t.losses, t.ties] as [number, number, number]),
        realChamp: s.teams.findIndex((t) => t.ownerId === s.champion),
        realField: s.teams.map((t, i) => (t.madePlayoffs ? i : -1)).filter((i) => i >= 0),
      };
    });
  const names: Record<string, string> = {};
  for (const s of seasons) for (const id of s.teams) names[id] = manager(id).name;
  return (parallelCache = { seasons, names });
}

export type ParallelCheck = {
  year: number;
  real: string;
  replayed: string;
  championOk: boolean;
  standingsOk: boolean;
  gamesMatched: number;
  gamesTotal: number;
};
/** Replays each real season with the default settings and compares it with what really happened. */
export function parallelCheck(): ParallelCheck[] {
  const m = getModel();
  const { seasons, names } = parallelData();
  return seasons.map((s) => {
    const r = simulate(s, DEFAULTS);
    const view = m.seasons.find((x) => x.year === s.year)!;
    const real = view.bracket.filter((g) => !/place/i.test(g.label) && g.slots.every((x) => x.ownerId));
    const simGames = r.games.map((g) => ({ a: s.teams[g.a], b: s.teams[g.b], w: s.teams[g.winner], week: g.week }));
    const matched = simGames.filter((g) =>
      real.some((x) => x.week === g.week && x.winner === g.w && x.slots.some((y) => y.ownerId === g.a) && x.slots.some((y) => y.ownerId === g.b)),
    ).length;
    const standingsOk = s.real.every((x, i) => x[0] === r.rec[i].w && x[1] === r.rec[i].l && x[2] === r.rec[i].t);
    return {
      year: s.year,
      real: names[s.teams[s.realChamp]],
      replayed: names[s.teams[r.champion]],
      championOk: r.champion === s.realChamp,
      standingsOk,
      gamesMatched: matched,
      gamesTotal: simGames.length,
    };
  });
}

/** The current season's standings under each scoring format, from whatIfScoring (current season only). */
export function scoringTable() {
  const wi = whatIfScoring();
  if (!wi) return null;
  const cur = getModel().current;
  return {
    year: cur.year,
    throughWeek: cur.latestWeek,
    scenarios: SCENARIOS,
    rows: cur.teams.map((t) => ({
      ownerId: t.ownerId,
      teamName: t.teamName,
      rank: t.rank,
      w: t.wins,
      l: t.losses,
      by: Object.fromEntries(
        SCENARIOS.map((sc) => {
          const x = wi[sc.id].find((y) => y.ownerId === t.ownerId)!;
          return [sc.id, { rank: x.rank, w: x.w, l: x.l }];
        }),
      ) as Record<string, { rank: number; w: number; l: number }>,
    })),
    playoffTeams: cur.playoffTeams,
  };
}

/* ---------- playoff path ---------- */
function phi(z: number) {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989423 * Math.exp((-z * z) / 2);
  const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return z > 0 ? 1 - p : p;
}

export type PathStep = { week: number; round: string; text: string; chance: number | null; detail: string | null; done: "won" | "lost" | null };
export type PathTeam = { ownerId: string; teamName: string; seed: number; mean: number; sd: number; title: number; out: boolean; steps: PathStep[] };

export function playoffPath(year?: number) {
  const s: SeasonView = year ? season(year) : getModel().current;
  const regular = rosterWeeks().filter((r) => r.season === s.year && r.week < s.playoffStart);
  const stat = new Map<string, { m: number; sd: number }>();
  for (const t of s.teams) {
    const pts = regular.filter((r) => r.ownerId === t.ownerId).map((r) => r.points);
    const mean = pts.reduce((a, b) => a + b, 0) / (pts.length || 1);
    const sd = Math.sqrt(pts.reduce((a, b) => a + (b - mean) ** 2, 0) / (pts.length || 1));
    stat.set(t.ownerId, { m: mean, sd });
  }
  const beat = (a: string, b: string) => {
    const A = stat.get(a)!, B = stat.get(b)!;
    return phi((A.m - B.m) / Math.sqrt(A.sd ** 2 + B.sd ** 2));
  };
  const seedOf = new Map(s.teams.map((t) => [t.ownerId, t.rank]));
  const teamName = new Map(s.teams.map((t) => [t.ownerId, t.teamName]));
  const label = (id: string) => `${manager(id).name} (seed ${seedOf.get(id)})`;

  const games = [...s.bracket].filter((g) => !/place/i.test(g.label)).sort((a, b) => a.round - b.round || a.id - b.id);
  const byId = new Map(games.map((g) => [g.id, g]));
  type Dist = Map<string, number>;
  const slotDist = new Map<string, Dist>(); // `${gameId}|${0 or 1}`
  const winDist = new Map<number, Dist>();
  const fromId = (from: string | null) => {
    const mt = from?.match(/Winner of game (\d+)/);
    return mt ? Number(mt[1]) : null;
  };
  for (const g of games) {
    const sides = g.slots.map((sl, i) => {
      const d: Dist = sl.ownerId ? new Map([[sl.ownerId, 1]]) : new Map(winDist.get(fromId(sl.from) ?? -1) ?? []);
      slotDist.set(`${g.id}|${i}`, d);
      return d;
    });
    const w: Dist = new Map();
    if (g.winner) w.set(g.winner, 1);
    else
      for (const [a, pa] of sides[0])
        for (const [b, pb] of sides[1]) {
          const p = beat(a, b);
          w.set(a, (w.get(a) ?? 0) + pa * pb * p);
          w.set(b, (w.get(b) ?? 0) + pa * pb * (1 - p));
        }
    winDist.set(g.id, w);
  }

  const describe = (g: (typeof games)[number], i: number, depth: number): string => {
    const sl = g.slots[i];
    if (sl.ownerId) return label(sl.ownerId);
    const src = byId.get(fromId(sl.from) ?? -1);
    if (!src) return "an opponent still to be decided";
    if (depth >= 2) return "the winner of an earlier game";
    const part = (k: number) => {
      const t = describe(src, k, depth + 1);
      return t.startsWith("the winner") ? `(${t})` : t;
    };
    return `the winner of ${part(0)} vs ${part(1)}`;
  };

  const teams: PathTeam[] = [];
  const entering = games.filter((g) => g.slots.some((x) => x.ownerId));
  const field = new Set(entering.flatMap((g) => g.slots.map((x) => x.ownerId).filter((x): x is string => !!x)));
  for (const id of field) {
    const steps: PathStep[] = [];
    const first = games.find((g) => g.slots.some((x) => x.ownerId === id))!;
    if (first.round > 1) {
      const opener = games.find((g) => g.round === 1);
      if (opener) steps.push({ week: opener.week, round: "Bye", text: `First-round bye in week ${opener.week}`, chance: null, detail: null, done: null });
    }
    let g: (typeof games)[number] | undefined = first;
    let title = 1;
    let out = false;
    while (g) {
      const gid = g.id;
      const i = [0, 1].find((k) => slotDist.get(`${gid}|${k}`)?.has(id)) ?? 0;
      const other = 1 - i;
      if (g.winner) {
        const oppId = g.slots[other].ownerId ?? [...(slotDist.get(`${g.id}|${other}`)?.keys() ?? [])][0];
        const won = g.winner === id;
        const mine = g.slots[i].points;
        const theirs = g.slots[other].points;
        steps.push({
          week: g.week,
          round: g.label,
          text: `${won ? "Beat" : "Lost to"} ${oppId ? label(oppId) : "an opponent"} in week ${g.week}${mine != null && theirs != null ? `, ${mine.toFixed(1)} to ${theirs.toFixed(1)}` : ""}`,
          chance: null,
          detail: null,
          done: won ? "won" : "lost",
        });
        if (!won) {
          out = true;
          title = 0;
          break;
        }
      } else {
        const opps = [...(slotDist.get(`${g.id}|${other}`) ?? [])].filter(([k]) => k !== id).sort((a, b) => b[1] - a[1]);
        const p = opps.reduce((a, [k, pk]) => a + pk * beat(id, k), 0);
        const single = opps.length === 1 && opps[0][1] > 0.999;
        steps.push({
          week: g.week,
          round: g.label,
          text: single ? `Beat ${label(opps[0][0])} in week ${g.week}` : `Beat ${describe(g, other, 0)} in week ${g.week}`,
          chance: p,
          detail: single || !opps.length ? null : `Win chance against each: ${opps.map(([k]) => `${manager(k).name} ${Math.round(beat(id, k) * 100)}%`).join(", ")}`,
          done: null,
        });
        title *= p;
      }
      const cur: (typeof games)[number] = g;
      g = games.find((x) => x.round > cur.round && x.slots.some((sl) => fromId(sl.from) === cur.id || sl.ownerId === id));
    }
    const st = stat.get(id)!;
    teams.push({ ownerId: id, teamName: teamName.get(id) ?? "", seed: seedOf.get(id) ?? 0, mean: r1(st.m), sd: r1(st.sd), title: out ? 0 : title, out, steps });
  }
  teams.sort((a, b) => b.title - a.title || a.seed - b.seed);
  const champ = s.champion ? teams.find((t) => t.ownerId === s.champion) ?? null : null;
  return { year: s.year, complete: s.complete, playoffStart: s.playoffStart, latestWeek: s.latestWeek, teams, champion: champ };
}
