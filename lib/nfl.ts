// Phase 3: real NFL usage data (nflverse) and ADP (Fantasy Football Calculator) joined to league rosters.
import fs from "node:fs";
import path from "node:path";

/* eslint-disable @typescript-eslint/no-explicit-any */

type Week = { w: number; team: string; opp?: string; tgt: number; car: number; att: number; rec: number; pts: number; tgtShare: number; airShare: number; recYd: number; rushYd: number; passYd: number; td: number; pTd: number };
type NflData = {
  generatedAt: string;
  season: number;
  throughWeek: number;
  players: Record<string, { name: string; pos: string; team: string }>;
  weekly: Record<string, Week[]>;
  snaps: Record<string, Record<string, number>>;
  injuries: Record<string, { week: number; status: string; injury: string }>;
  idmap: Record<string, string>; // sleeper id -> gsis id
  adpMeta?: Record<string, number>;
  adp: Record<string, { name: string; pos: string; team: string; adp: number; high: number; low: number; stdev: number; drafts: number }[]>;
};

let nflCache: NflData | null = null;
let snapCache: any;
export function hasNfl() {
  return fs.existsSync(path.join(process.cwd(), "data/nfl.json"));
}
function nfl(): NflData {
  return (nflCache ??= JSON.parse(fs.readFileSync(path.join(process.cwd(), "data/nfl.json"), "utf8")));
}
function snapshot(): any {
  return (snapCache ??= JSON.parse(fs.readFileSync(path.join(process.cwd(), "data/snapshot.json"), "utf8")));
}
export function nflMeta() {
  const d = nfl();
  return { season: d.season, throughWeek: d.throughWeek, generatedAt: d.generatedAt };
}

const r1 = (n: number) => Math.round(n * 10) / 10;
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

/* ---------- expected points from opportunity (our own simple model) ---------- */
// For each position, find how many fantasy points the average target, carry and pass attempt is worth
// (ordinary least squares, no intercept). A player's expected points are his opportunities times those values.
function ols(X: number[][], y: number[]) {
  const k = X[0].length;
  const A = Array.from({ length: k }, () => Array(k + 1).fill(0));
  for (let i = 0; i < X.length; i++)
    for (let a = 0; a < k; a++) {
      for (let b = 0; b < k; b++) A[a][b] += X[i][a] * X[i][b];
      A[a][k] += X[i][a] * y[i];
    }
  for (let c = 0; c < k; c++) {
    let p = c;
    for (let r = c + 1; r < k; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    [A[c], A[p]] = [A[p], A[c]];
    const d = A[c][c] || 1e-9;
    for (let j = c; j <= k; j++) A[c][j] /= d;
    for (let r = 0; r < k; r++)
      if (r !== c) {
        const f = A[r][c];
        for (let j = c; j <= k; j++) A[r][j] -= f * A[c][j];
      }
  }
  return A.map((row) => row[k]);
}

let coefCache: Record<string, number[]> | null = null;
function coefs() {
  if (coefCache) return coefCache;
  const d = nfl();
  const by: Record<string, { X: number[][]; y: number[] }> = {};
  for (const [g, rows] of Object.entries(d.weekly)) {
    const pos = d.players[g].pos;
    for (const r of rows) {
      const x = pos === "QB" ? [r.att, r.car] : [r.tgt, r.car];
      if (x[0] + x[1] === 0) continue;
      (by[pos] ??= { X: [], y: [] }).X.push(x);
      by[pos].y.push(r.pts);
    }
  }
  coefCache = Object.fromEntries(Object.entries(by).map(([pos, v]) => [pos, ols(v.X, v.y)]));
  return coefCache;
}
const expWeek = (pos: string, r: Week) => {
  const c = coefs()[pos] ?? [0, 0];
  return pos === "QB" ? c[0] * r.att + c[1] * r.car : c[0] * r.tgt + c[1] * r.car;
};

/* ---------- league rosters ---------- */
function currentRosters() {
  const s = snapshot().seasons.at(-1);
  const owner: Record<string, string> = {}; // sleeper player id -> owner id
  const rostered = new Set<string>();
  for (const r of s.rosters) {
    const o = r.owner_id ?? `unowned-${r.roster_id}`;
    for (const p of r.players ?? []) {
      owner[p] = o;
      rostered.add(p);
    }
  }
  return { owner, rostered, season: Number(s.league.season) };
}

export type Line = {
  gsis: string;
  name: string;
  pos: string;
  team: string;
  ownerId: string | null;
  games: number;
  ppg: number;
  last4: number; // fantasy points per game, last four weeks
  expPg: number; // expected points per game from usage
  gapPg: number; // actual minus expected, per game
  opp4: number; // targets + carries (or attempts) per game, last four weeks
  tgt4: number;
  att4: number;
  car4: number;
  share4: number; // target share, last four weeks (percent)
  snap4: number | null; // offensive snap share, last four weeks (percent)
  trend: number; // last-four ppg minus season ppg
  injury: string;
  opps: number;
};

function line(gsis: string, ownerId: string | null): Line | null {
  const d = nfl();
  const rows = d.weekly[gsis];
  const p = d.players[gsis];
  if (!rows || !p) return null;
  const sorted = [...rows].sort((a, b) => a.w - b.w);
  const last = sorted.slice(-4);
  const games = sorted.length;
  const exp = sorted.reduce((a, r) => a + expWeek(p.pos, r), 0);
  const pts = sorted.reduce((a, r) => a + r.pts, 0);
  const sn = Object.entries(d.snaps[gsis] ?? {}).map(([w, v]) => [Number(w), v] as const).sort((a, b) => a[0] - b[0]).slice(-4).map((x) => x[1]);
  const inj = d.injuries[gsis];
  const opps = sorted.reduce((a, r) => a + (p.pos === "QB" ? r.att + r.car : r.tgt + r.car), 0);
  const ppg = pts / games;
  const last4 = mean(last.map((r) => r.pts));
  return {
    gsis,
    name: p.name,
    pos: p.pos,
    team: sorted[sorted.length - 1].team,
    ownerId,
    games,
    ppg: r1(ppg),
    last4: r1(last4),
    expPg: r1(exp / games),
    gapPg: r1((pts - exp) / games),
    opp4: r1(mean(last.map((r) => (p.pos === "QB" ? r.att + r.car : r.tgt + r.car)))),
    tgt4: r1(mean(last.map((r) => r.tgt))),
    att4: r1(mean(last.map((r) => r.att))),
    car4: r1(mean(last.map((r) => r.car))),
    share4: r1(mean(last.map((r) => r.tgtShare)) * 100),
    snap4: sn.length ? r1((mean(sn) <= 1 ? mean(sn) * 100 : mean(sn))) : null,
    trend: r1(last4 - ppg),
    injury: inj && inj.status && inj.week >= d.throughWeek - 1 ? `${inj.status}${inj.injury ? ` (${inj.injury})` : ""}` : "",
    opps,
  };
}

function allRostered(): Line[] {
  const d = nfl();
  const { owner } = currentRosters();
  const out: Line[] = [];
  for (const [sid, o] of Object.entries(owner)) {
    const g = d.idmap[sid];
    if (!g) continue;
    const l = line(g, o);
    if (l) out.push(l);
  }
  return out;
}

const enough = (l: Line) => (l.pos === "QB" ? l.opps >= 150 : l.opps >= 50);

export function regressionRadar() {
  const rostered = allRostered().filter(enough);
  return {
    hot: [...rostered].sort((a, b) => b.gapPg - a.gapPg).slice(0, 12),
    cold: [...rostered].sort((a, b) => a.gapPg - b.gapPg).slice(0, 12),
    count: rostered.length,
  };
}

export function rosterUsage(ownerId: string) {
  const rows = allRostered().filter((l) => l.ownerId === ownerId);
  const order = ["QB", "RB", "WR", "TE"];
  rows.sort((a, b) => order.indexOf(a.pos) - order.indexOf(b.pos) || b.ppg - a.ppg);
  return rows;
}

export function waiverRadar() {
  const d = nfl();
  const { rostered } = currentRosters();
  const takenGsis = new Set([...rostered].map((s) => d.idmap[s]).filter(Boolean));
  const out: (Line & { score: number })[] = [];
  for (const g of Object.keys(d.weekly)) {
    if (takenGsis.has(g)) continue;
    const l = line(g, null);
    if (!l || l.games < 3) continue;
    const recent = d.weekly[g].filter((r) => r.w > d.throughWeek - 4);
    if (recent.length < 2) continue;
    const expRecent = mean(recent.map((r) => expWeek(l.pos, r)));
    out.push({ ...l, score: 0.5 * l.last4 + 0.5 * expRecent });
  }
  out.sort((a, b) => b.score - a.score);
  const byPos = Object.fromEntries(["QB", "RB", "WR", "TE"].map((p) => [p, out.filter((x) => x.pos === p).slice(0, 6)]));
  return { top: out.slice(0, 15), byPos, count: out.length, throughWeek: d.throughWeek };
}

/* ---------- draft vs the market (ADP) ---------- */
const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[.'’-]/g, " ")
    .replace(/\b(jr|sr|ii|iii|iv|v)\b/g, "")
    .replace(/\s+/g, " ")
    .trim();

export type AdpPick = { pick: number; round: number; ownerId: string; name: string; pos: string; adp: number; gap: number };

export function draftVsAdp(year: number) {
  if (!hasNfl()) return null;
  const d = nfl();
  const list = d.adp[String(year)];
  if (!list?.length) return null;
  const s = snapshot().seasons.find((x: any) => Number(x.league.season) === year);
  const draft = s.drafts.find((x: any) => x.picks.length > 0);
  if (!draft) return null;
  const ownerOf: Record<number, string> = Object.fromEntries(s.rosters.map((r: any) => [r.roster_id, r.owner_id ?? `unowned-${r.roster_id}`]));
  const byName = new Map(list.map((p) => [norm(p.name), p]));
  const picks: AdpPick[] = [];
  for (const p of draft.picks) {
    const info = snapshot().players[String(p.player_id)];
    if (!info) continue;
    const m = byName.get(norm(info.name)) ?? (info.pos === "DEF" ? list.find((q) => q.pos === "DEF" && q.team === info.team) : undefined);
    if (!m) continue;
    // gap > 0 means he was taken later than the market expected (a value), gap < 0 means taken earlier (a reach).
    picks.push({ pick: p.pick_no, round: p.round, ownerId: ownerOf[p.roster_id], name: info.name, pos: info.pos, adp: m.adp, gap: r1(p.pick_no - m.adp) });
  }
  const by = new Map<string, AdpPick[]>();
  for (const p of picks) by.set(p.ownerId, [...(by.get(p.ownerId) ?? []), p]);
  const managers = [...by.entries()]
    .map(([ownerId, ps]) => ({
      ownerId,
      matched: ps.length,
      net: r1(ps.reduce((a, p) => a + p.gap, 0)),
      reaches: ps.filter((p) => p.gap < -8).length,
      values: ps.filter((p) => p.gap > 8).length,
      biggestReach: [...ps].sort((a, b) => a.gap - b.gap)[0],
      biggestValue: [...ps].sort((a, b) => b.gap - a.gap)[0],
    }))
    .sort((a, b) => b.net - a.net);
  const total = draft.picks.length;
  return {
    managers,
    reaches: [...picks].sort((a, b) => a.gap - b.gap).slice(0, 10),
    values: [...picks].sort((a, b) => b.gap - a.gap).slice(0, 10),
    matched: picks.length,
    total,
    drafts: d.adpMeta?.[String(year)] ?? 0,
  };
}

/* ---------- raw access for other modules ---------- */
export function gsisOf(sleeperId: string): string | undefined {
  return hasNfl() ? nfl().idmap[sleeperId] : undefined;
}
export function weekRow(gsis: string, week: number) {
  return hasNfl() ? nfl().weekly[gsis]?.find((r) => r.w === week) : undefined;
}
export function allWeekly() {
  const d = nfl();
  return { weekly: d.weekly, players: d.players, throughWeek: d.throughWeek };
}
export function leagueRosters() {
  return currentRosters();
}

export function playerLine(sleeperId: string, ownerId: string | null = null): Line | null {
  const g = gsisOf(sleeperId);
  return g ? line(g, ownerId) : null;
}

export function sleeperIdOf(gsis: string): string | undefined {
  if (!hasNfl()) return undefined;
  for (const [sid, g] of Object.entries(nfl().idmap)) if (g === gsis) return sid;
  return undefined;
}

export function adpBoard(year?: number) {
  if (!hasNfl()) return { year: 0, rows: [] as { name: string; pos: string; team: string; adp: number }[] };
  const d = nfl();
  const years = Object.keys(d.adp).map(Number).filter((y) => d.adp[String(y)].length > 0).sort((a, b) => b - a);
  const y = year && d.adp[String(year)]?.length ? year : years[0];
  return { year: y, rows: d.adp[String(y)].map((p) => ({ name: p.name, pos: p.pos, team: p.team, adp: p.adp })) };
}
