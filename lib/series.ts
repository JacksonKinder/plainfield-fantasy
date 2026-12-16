// Phase 5 data for charts and tools: weekly series, time machine, Elo history, what-if scoring,
// matchup previews, positional strength, defense vs position, Wrapped.
import { getModel, manager, season as seasonView, teamIn } from "./league";
import { draftLab, lineups, pickups, rawSnapshot, rosterWeeks, trades } from "./analytics";
import { allWeekly, gsisOf, hasNfl, rosterUsage, weekRow, type Line } from "./nfl";
import { pairHistory } from "./lists";

/* eslint-disable @typescript-eslint/no-explicit-any */
const r1 = (n: number) => Math.round(n * 10) / 10;
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const sd = (xs: number[]) => {
  const m = mean(xs);
  return xs.length ? Math.sqrt(mean(xs.map((x) => (x - m) ** 2))) : 0;
};
const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const h = s.length / 2;
  return s.length % 2 ? s[Math.floor(h)] : (s[h - 1] + s[h]) / 2;
};

/* ---------- weekly scores ---------- */
export function weeklyScores(year: number) {
  const s = seasonView(year);
  const rws = rosterWeeks().filter((r) => r.season === year && r.week < s.playoffStart);
  const weeks = [...new Set(rws.map((r) => r.week))].sort((a, b) => a - b);
  return {
    weeks,
    series: s.teams.map((t) => ({
      ownerId: t.ownerId,
      label: t.teamName,
      values: weeks.map((w) => rws.find((r) => r.week === w && r.ownerId === t.ownerId)?.points ?? null),
    })),
  };
}

/* ---------- time machine: standings after each week ---------- */
export type SnapRow = { ownerId: string; teamName: string; w: number; l: number; t: number; pf: number; rank: number };
export function weekSnapshots(year: number) {
  const m = getModel();
  const s = seasonView(year);
  const games = m.games.filter((g) => g.season === year && g.kind === "regular");
  const weeks = [...new Set(games.map((g) => g.week))].sort((a, b) => a - b);
  const st = new Map(s.teams.map((t) => [t.ownerId, { w: 0, l: 0, t: 0, pf: 0, teamName: t.teamName }]));
  const snaps: { week: number; rows: SnapRow[] }[] = [];
  for (const wk of weeks) {
    const gs = games.filter((g) => g.week === wk);
    const pts = gs.flatMap((g) => [g.a.points, g.b.points]);
    const med = median(pts);
    for (const g of gs) {
      for (const [me, them] of [[g.a, g.b], [g.b, g.a]] as const) {
        const x = st.get(me.ownerId)!;
        x.pf += me.points;
        if (me.points > them.points) x.w++;
        else if (me.points < them.points) x.l++;
        else x.t++;
        if (s.hasMedian) {
          if (me.points > med) x.w++;
          else if (me.points < med) x.l++;
          else x.t++;
        }
      }
    }
    const rows = [...st.entries()]
      .map(([ownerId, x]) => ({ ownerId, teamName: x.teamName, w: x.w, l: x.l, t: x.t, pf: Math.round(x.pf * 100) / 100, rank: 0 }))
      .sort((a, b) => b.w + b.t / 2 - (a.w + a.t / 2) || b.pf - a.pf);
    rows.forEach((r, i) => (r.rank = i + 1));
    snaps.push({ week: wk, rows });
  }
  return snaps;
}

/* ---------- Elo history ---------- */
export function eloHistory() {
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
  const series: Record<string, { x: number; season: number; week: number; rating: number }[]> = {};
  const slots = [...new Set(games.map((g) => g.season * 100 + g.week))];
  let x = 0;
  for (const slot of slots) {
    x++;
    const gs = games.filter((g) => g.season * 100 + g.week === slot);
    const touched = new Set<string>();
    for (const g of gs) {
      const a = get(g.a.ownerId), b = get(g.b.ownerId);
      const ea = 1 / (1 + 10 ** ((b - a) / 400));
      const sa = g.a.points > g.b.points ? 1 : g.a.points < g.b.points ? 0 : 0.5;
      rating.set(g.a.ownerId, a + 20 * (sa - ea));
      rating.set(g.b.ownerId, b + 20 * (ea - sa));
      touched.add(g.a.ownerId);
      touched.add(g.b.ownerId);
    }
    for (const id of touched) (series[id] ??= []).push({ x, season: Math.floor(slot / 100), week: slot % 100, rating: Math.round(get(id)) });
  }
  const seasonStarts = slots.map((s, i) => ({ s, i: i + 1 })).filter((q, i, arr) => i === 0 || Math.floor(arr[i - 1].s / 100) !== Math.floor(q.s / 100)).map((q) => ({ x: q.i, year: Math.floor(q.s / 100) }));
  return { series, seasonStarts };
}

/* ---------- what-if scoring (current season, needs NFL data) ---------- */
export type Scenario = "standard" | "half" | "sixpt";
export const SCENARIOS: { id: Scenario; label: string; blurb: string }[] = [
  { id: "standard", label: "Standard (no PPR)", blurb: "Catches are worth nothing. Only yards and touchdowns count." },
  { id: "half", label: "Half PPR", blurb: "Each catch is worth half a point instead of a full point." },
  { id: "sixpt", label: "6-point passing TDs", blurb: "Quarterbacks get 6 points for a touchdown pass instead of 4." },
];

export function whatIfScoring() {
  if (!hasNfl()) return null;
  const m = getModel();
  const cur = m.current;
  const rws = rosterWeeks().filter((r) => r.season === cur.year && r.week < cur.playoffStart);
  const adjust = (scn: Scenario, pid: string, week: number) => {
    const g = gsisOf(pid);
    const row = g ? weekRow(g, week) : undefined;
    if (!row) return 0;
    return scn === "standard" ? -row.rec : scn === "half" ? -0.5 * row.rec : 2 * row.pTd;
  };
  const games = m.games.filter((g) => g.season === cur.year && g.kind === "regular");
  const weeks = [...new Set(games.map((g) => g.week))].sort((a, b) => a - b);
  const out: Record<string, { rank: number; w: number; l: number; pf: number }[]> = {};
  const idOf = new Map(rws.map((r) => [`${r.week}|${r.rosterId}`, r]));
  for (const scn of SCENARIOS.map((x) => x.id)) {
    const st = new Map(cur.teams.map((t) => [t.ownerId, { w: 0, l: 0, pf: 0 }]));
    for (const wk of weeks) {
      const gs = games.filter((g) => g.week === wk);
      const adj = new Map<number, number>();
      for (const g of gs)
        for (const side of [g.a, g.b]) {
          const rw = idOf.get(`${wk}|${side.rosterId}`);
          adj.set(side.rosterId, side.points + (rw ? rw.starters.reduce((a, pid) => a + adjust(scn, pid, wk), 0) : 0));
        }
      const med = median([...adj.values()]);
      for (const g of gs) {
        const a = adj.get(g.a.rosterId)!, b = adj.get(g.b.rosterId)!;
        for (const [id, mine, theirs] of [[g.a.ownerId, a, b], [g.b.ownerId, b, a]] as const) {
          const x = st.get(id)!;
          x.pf += mine;
          if (mine > theirs) x.w++;
          else if (mine < theirs) x.l++;
          if (cur.hasMedian) {
            if (mine > med) x.w++;
            else if (mine < med) x.l++;
          }
        }
      }
    }
    const rows = cur.teams.map((t) => ({ ownerId: t.ownerId, ...st.get(t.ownerId)!, rank: 0 }));
    rows.sort((a, b) => b.w - a.w || b.pf - a.pf);
    rows.forEach((r, i) => (r.rank = i + 1));
    out[scn] = rows.map((r) => ({ ownerId: r.ownerId, rank: r.rank, w: r.w, l: r.l, pf: r1(r.pf) })) as any;
  }
  return out as Record<Scenario, { ownerId: string; rank: number; w: number; l: number; pf: number }[]>;
}

/* ---------- matchup previews ---------- */
function phi(z: number) {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989423 * Math.exp((-z * z) / 2);
  const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return z > 0 ? 1 - p : p;
}

export function teamParams(year: number) {
  const s = seasonView(year);
  const rws = rosterWeeks().filter((r) => r.season === year && r.week < s.playoffStart);
  const out = new Map<string, { m: number; sd: number }>();
  for (const t of s.teams) {
    const pts = rws.filter((r) => r.ownerId === t.ownerId).sort((a, b) => a.week - b.week).map((r) => r.points);
    out.set(t.ownerId, { m: 0.5 * mean(pts) + 0.5 * mean(pts.slice(-6)), sd: Math.max(18, sd(pts)) });
  }
  return out;
}

export function previews() {
  const m = getModel();
  const cur = m.current;
  const week = m.nflWeek || cur.latestWeek + 1;
  const params = teamParams(cur.year);
  let pairs: { a: string; b: string; label: string }[] = [];
  const bracket = cur.bracket.filter((g) => g.week === week && g.slots.every((x) => x.ownerId));
  if (bracket.length) pairs = bracket.map((g) => ({ a: g.slots[0].ownerId!, b: g.slots[1].ownerId!, label: g.label }));
  else {
    const raw = rawSnapshot().seasons.find((x: any) => Number(x.league.season) === cur.year);
    const ms: any[] = raw.matchups[week] ?? [];
    const ownerOf: Record<number, string> = Object.fromEntries(raw.rosters.map((r: any) => [r.roster_id, r.owner_id]));
    const by = new Map<number, any[]>();
    for (const x of ms) if (x.matchup_id != null) by.set(x.matchup_id, [...(by.get(x.matchup_id) ?? []), x]);
    pairs = [...by.values()].filter((p) => p.length === 2).map((p) => ({ a: ownerOf[p[0].roster_id], b: ownerOf[p[1].roster_id], label: "Regular season" }));
  }
  return {
    week,
    games: pairs.map((p) => {
      const A = params.get(p.a)!, B = params.get(p.b)!;
      const winA = phi((A.m - B.m) / Math.sqrt(A.sd ** 2 + B.sd ** 2));
      const key = (id: string): Line[] => (hasNfl() ? [...rosterUsage(id)].sort((x, y) => y.last4 - x.last4).slice(0, 3) : []);
      return { ...p, aMean: r1(A.m), bMean: r1(B.m), winA, history: pairHistory(p.a, p.b), aKey: key(p.a), bKey: key(p.b), aTeam: teamIn(cur.year, p.a)?.teamName ?? "", bTeam: teamIn(cur.year, p.b)?.teamName ?? "" };
    }),
  };
}

/* ---------- positional strength and defense vs position ---------- */
export type StrengthRow = { ownerId: string; qb: number; rb: number; wr: number; te: number; flex: number; total: number; injured: number; ranks: Record<string, number> };
export function positionStrength(): StrengthRow[] {
  if (!hasNfl()) return [];
  const m = getModel();
  const rows = m.current.teams.map((t) => {
    const ps = rosterUsage(t.ownerId);
    const top = (pos: string, n: number) => ps.filter((p) => p.pos === pos).sort((a, b) => b.ppg - a.ppg).slice(0, n);
    const qb = top("QB", 1), rb = top("RB", 2), wr = top("WR", 2), te = top("TE", 1);
    const used = new Set([...qb, ...rb, ...wr, ...te].map((p) => p.gsis));
    const flex = ps.filter((p) => ["RB", "WR", "TE"].includes(p.pos) && !used.has(p.gsis)).sort((a, b) => b.ppg - a.ppg).slice(0, 2);
    const sum = (xs: Line[]) => r1(xs.reduce((a, p) => a + p.ppg, 0));
    return { ownerId: t.ownerId, qb: sum(qb), rb: sum(rb), wr: sum(wr), te: sum(te), flex: sum(flex), total: 0, injured: ps.filter((p) => p.injury).length, ranks: {} as Record<string, number> };
  });
  for (const r of rows) r.total = r1(r.qb + r.rb + r.wr + r.te + r.flex);
  for (const k of ["qb", "rb", "wr", "te", "flex", "total"] as const) {
    const sorted = [...rows].sort((a, b) => b[k] - a[k]);
    sorted.forEach((r, i) => (r.ranks[k] = i + 1));
  }
  return rows.sort((a, b) => b.total - a.total);
}

export function defenseVsPosition() {
  if (!hasNfl()) return null;
  const { weekly, players, throughWeek } = allWeekly();
  const sums = new Map<string, number>(); // `${def}|${pos}` -> points
  const games = new Map<string, Set<number>>(); // def -> weeks
  for (const [g, rows] of Object.entries(weekly)) {
    const pos = players[g].pos;
    for (const r of rows) {
      if (!r.opp) continue;
      sums.set(`${r.opp}|${pos}`, (sums.get(`${r.opp}|${pos}`) ?? 0) + r.pts);
      (games.get(r.opp) ?? games.set(r.opp, new Set()).get(r.opp)!).add(r.w);
    }
  }
  const teams = [...games.keys()].sort();
  const table = teams.map((t) => {
    const n = games.get(t)!.size;
    const cells = Object.fromEntries(["QB", "RB", "WR", "TE"].map((p) => [p, (sums.get(`${t}|${p}`) ?? 0) / n])) as Record<string, number>;
    return { team: t, games: n, cells };
  });
  const ranks: Record<string, Record<string, number>> = {};
  for (const p of ["QB", "RB", "WR", "TE"]) {
    const sorted = [...table].sort((a, b) => b.cells[p] - a.cells[p]);
    sorted.forEach((r, i) => ((ranks[r.team] ??= {})[p] = i + 1));
  }
  return { table, ranks, throughWeek };
}

/* ---------- wrapped ---------- */
export function wrapped(ownerId: string, year: number) {
  const m = getModel();
  const s = seasonView(year);
  const t = teamIn(year, ownerId);
  if (!t) return null;
  const done = m.games.filter((g) => g.season === year && g.kind !== "consolation").filter((g) => s.complete || g.week < (m.nflWeek || s.latestWeek));
  const lines = done
    .filter((g) => g.a.ownerId === ownerId || g.b.ownerId === ownerId)
    .map((g) => {
      const me = g.a.ownerId === ownerId ? g.a : g.b;
      const opp = me === g.a ? g.b : g.a;
      return { week: g.week, pts: me.points, oppPts: opp.points, opp: opp.ownerId };
    });
  const best = [...lines].sort((a, b) => b.pts - a.pts)[0];
  const worst = [...lines].filter((l) => l.pts > 0).sort((a, b) => a.pts - b.pts)[0];
  const byPid = new Map<string, number>();
  for (const rw of rosterWeeks().filter((r) => r.season === year && r.ownerId === ownerId))
    for (const pid of rw.starters) byPid.set(pid, (byPid.get(pid) ?? 0) + (rw.pp[pid] ?? 0));
  const star = [...byPid.entries()].sort((a, b) => b[1] - a[1])[0];
  const pickup = pickups().all.filter((p) => p.season === year && p.ownerId === ownerId).sort((a, b) => b.started - a.started)[0];
  const tr = trades().rows.filter((r) => r.season === year && r.sides.some((x) => x.ownerId === ownerId));
  const tradeNet = r1(tr.reduce((a, r) => a + (r.sides.find((x) => x.ownerId === ownerId)?.net ?? 0), 0));
  const wins = new Map<string, number>();
  const losses = new Map<string, number>();
  for (const l of lines) {
    if (l.pts > l.oppPts) wins.set(l.opp, (wins.get(l.opp) ?? 0) + 1);
    if (l.pts < l.oppPts) losses.set(l.opp, (losses.get(l.opp) ?? 0) + 1);
  }
  const eff = lineups(year).teams.find((x) => x.ownerId === ownerId);
  const draft = draftLab(year)?.grades.find((g) => g.ownerId === ownerId);
  const eh = eloHistory().series[ownerId] ?? [];
  const inYear = eh.filter((p) => p.season === year);
  const before = eh.filter((p) => p.season < year).at(-1)?.rating ?? 1500;
  return {
    team: t,
    finish: t.finish,
    complete: s.complete,
    best,
    worst,
    star: star ? { pid: star[0], pts: r1(star[1]) } : null,
    pickup,
    tradeCount: tr.length,
    tradeNet,
    luck: t.luck,
    efficiency: eff?.efficiency ?? null,
    draftTotal: draft?.total ?? null,
    victim: [...wins.entries()].sort((a, b) => b[1] - a[1])[0] ?? null,
    nemesis: [...losses.entries()].sort((a, b) => b[1] - a[1])[0] ?? null,
    eloChange: inYear.length ? inYear[inYear.length - 1].rating - before : 0,
    eloNow: inYear.length ? inYear[inYear.length - 1].rating : before,
    name: manager(ownerId).name,
  };
}
