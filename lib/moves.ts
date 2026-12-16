// Moves and psychology: trade habits, waiver timing, panic drops, draft receipts, trade history, keeper sheet.
// Everything runs at build time from data/snapshot.json (and data/nfl.json for the current season).
import { getModel, manager, season as seasonView } from "./league";
import { playerInfo, rawSnapshot, rosterWeeks, trades, type RW } from "./analytics";
import { adpBoard, allWeekly, gsisOf, hasNfl, nflMeta, rosterUsage, sleeperIdOf, weekRow } from "./nfl";
import { keeperTable } from "./tools";

/* eslint-disable @typescript-eslint/no-explicit-any */
const r1 = (n: number) => Math.round(n * 10) / 10;
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const SKILL = new Set(["QB", "RB", "WR", "TE"]);

/* ---------- shared indexes ---------- */
type Idx = {
  pts: Map<string, Map<number, number>>; // `${season}|${pid}` -> week -> points (while on any roster)
  rostered: Map<string, Set<string>>; // `${season}|${week}` -> every rostered player id
  rw: Map<string, RW>; // `${season}|${week}|${ownerId}`
  last: Map<number, number>; // last scored week per season
};
let idxCache: Idx | null = null;
function idx(): Idx {
  if (idxCache) return idxCache;
  const out: Idx = { pts: new Map(), rostered: new Map(), rw: new Map(), last: new Map() };
  for (const r of rosterWeeks()) {
    out.rw.set(`${r.season}|${r.week}|${r.ownerId}`, r);
    out.last.set(r.season, Math.max(out.last.get(r.season) ?? 0, r.week));
    const wk = `${r.season}|${r.week}`;
    let set = out.rostered.get(wk);
    if (!set) out.rostered.set(wk, (set = new Set()));
    for (const pid of r.players) {
      set.add(pid);
      const k = `${r.season}|${pid}`;
      let m = out.pts.get(k);
      if (!m) out.pts.set(k, (m = new Map()));
      m.set(r.week, r.pp[pid] ?? 0);
    }
  }
  return (idxCache = out);
}

const nflSeason = () => (hasNfl() ? nflMeta().season : -1);
function nflPts(season: number, week: number, pid: string): number | undefined {
  if (season !== nflSeason()) return undefined;
  const g = gsisOf(pid);
  return g ? weekRow(g, week)?.pts : undefined;
}
/** Points a player scored in a week, if the league (or NFL data for the current season) shows them. */
function seen(season: number, week: number, pid: string): number | undefined {
  return idx().pts.get(`${season}|${pid}`)?.get(week) ?? nflPts(season, week, pid);
}

type Tx = { season: number; week: number; when: number; type: string; owners: string[]; adds: [string, string][]; drops: [string, string][] };
let txCache: Tx[] | null = null;
function txs(): Tx[] {
  if (txCache) return txCache;
  const out: Tx[] = [];
  for (const s of rawSnapshot().seasons) {
    const year = Number(s.league.season);
    const ownerOf: Record<number, string> = Object.fromEntries(s.rosters.map((x: any) => [x.roster_id, x.owner_id ?? `unowned-${x.roster_id}`]));
    for (const [wk, list] of Object.entries<any[]>(s.transactions)) {
      for (const t of list) {
        if (t.status !== "complete") continue;
        out.push({
          season: year,
          week: Number(wk),
          when: t.created,
          type: t.type,
          owners: ((t.roster_ids ?? []) as number[]).map((r) => ownerOf[r]),
          adds: Object.entries<number>(t.adds ?? {}).map(([p, r]) => [p, ownerOf[r]]),
          drops: Object.entries<number>(t.drops ?? {}).map(([p, r]) => [p, ownerOf[r]]),
        });
      }
    }
  }
  return (txCache = out);
}

/* ---------- 1. trade psychology ---------- */
export type PairEdge = { a: string; b: string; n: number; edgeA: number; ahead: string | null };
export type Fleece = { season: number; week: number; winner: string; loser: string; edge: number; got: string[]; gave: string[] };
export type TradeHabit = { ownerId: string; trades: number; won: number; lost: number; shark: number; sucker: number; avgGain: number; avgGiven: number; net: number; small: boolean };

export function tradePsychology() {
  const rows = trades().rows.filter((r) => r.sides.length === 2);
  const multi = trades().rows.length - rows.length;
  const pairs = new Map<string, PairEdge>();
  const mg = new Map<string, { n: number; gains: number[]; losses: number[]; net: number }>();
  const fleeces: Fleece[] = [];
  for (const r of rows) {
    const [s0, s1] = r.sides;
    const edge0 = (s0.net - s1.net) / 2;
    const [a, b] = [s0.ownerId, s1.ownerId].sort();
    const k = `${a}|${b}`;
    const p = pairs.get(k) ?? { a, b, n: 0, edgeA: 0, ahead: null };
    p.n++;
    p.edgeA += a === s0.ownerId ? edge0 : -edge0;
    pairs.set(k, p);
    for (const [s, e] of [[s0, edge0], [s1, -edge0]] as const) {
      const m = mg.get(s.ownerId) ?? { n: 0, gains: [], losses: [], net: 0 };
      m.n++;
      m.net += e;
      if (e > 0) m.gains.push(e);
      else if (e < 0) m.losses.push(-e);
      mg.set(s.ownerId, m);
    }
    if (edge0 !== 0) {
      const [w, l] = edge0 > 0 ? [s0, s1] : [s1, s0];
      fleeces.push({ season: r.season, week: r.week, winner: w.ownerId, loser: l.ownerId, edge: r1(Math.abs(edge0)), got: w.gets, gave: w.gives });
    }
  }
  const pairList = [...pairs.values()]
    .map((p) => ({ ...p, edgeA: r1(p.edgeA), ahead: Math.abs(p.edgeA) < 0.05 ? null : p.edgeA > 0 ? p.a : p.b }))
    .sort((x, y) => y.n - x.n || Math.abs(y.edgeA) - Math.abs(x.edgeA));
  const habits: TradeHabit[] = [...mg.entries()]
    .map(([ownerId, m]) => {
      const decided = m.gains.length + m.losses.length;
      return {
        ownerId,
        trades: m.n,
        won: m.gains.length,
        lost: m.losses.length,
        shark: decided ? m.gains.length / decided : 0,
        sucker: decided ? m.losses.length / decided : 0,
        avgGain: r1(mean(m.gains)),
        avgGiven: r1(mean(m.losses)),
        net: r1(m.net),
        small: m.n < 3,
      };
    })
    .sort((x, y) => y.net - x.net);
  return { pairs: pairList, habits, fleeces: fleeces.sort((x, y) => y.edge - x.edge).slice(0, 8), multi, total: rows.length };
}

/* ---------- 2. waiver instincts ---------- */
const scoreLine = (pos: string) => (pos === "QB" ? 14 : 8); // "scoring" week for an unrostered player
export type Catch = {
  season: number;
  week: number;
  ownerId: string;
  pid: string;
  name: string;
  pos: string;
  kind: string;
  beforeWeeks: number;
  beforePpg: number | null;
  afterWeeks: number;
  afterPpg: number | null;
  lift: number | null;
  stint: number; // points while on that manager's roster
  missedWeeks: number | null; // weeks he scored while nobody had him (current season only)
  missedPts: number;
};
export type MissedPickup = { pid: string; name: string; pos: string; team: string; weeks: number; pts: number; best: number; grabbedBy: string | null; grabbedWeek: number | null };

export function waiverInstincts() {
  const I = idx();
  const catches: Catch[] = [];
  for (const t of txs()) {
    if (t.type !== "waiver" && t.type !== "free_agent") continue;
    const last = I.last.get(t.season) ?? 0;
    for (const [pid, ownerId] of t.adds) {
      const info = playerInfo(pid);
      if (!SKILL.has(info.pos)) continue;
      const before: number[] = [];
      for (let w = Math.max(1, t.week - 4); w < t.week; w++) {
        const p = seen(t.season, w, pid);
        if (p) before.push(p);
      }
      const after: number[] = [];
      let stint = 0;
      let on = false;
      for (let w = Math.max(t.week, 1); w <= last; w++) {
        const r = I.rw.get(`${t.season}|${w}|${ownerId}`);
        if (r?.players.includes(pid)) {
          on = true;
          const p = r.pp[pid] ?? 0;
          stint += p;
          if (p && after.length < 4) after.push(p);
        } else if (on) break;
      }
      let missedWeeks: number | null = null;
      let missedPts = 0;
      if (t.season === nflSeason()) {
        missedWeeks = 0;
        for (let w = 1; w < t.week; w++) {
          if (I.rostered.get(`${t.season}|${w}`)?.has(pid)) continue;
          const p = nflPts(t.season, w, pid);
          if (p !== undefined && p >= scoreLine(info.pos)) {
            missedWeeks++;
            missedPts += p;
          }
        }
      }
      const bp = before.length ? mean(before) : null;
      const ap = after.length ? mean(after) : null;
      catches.push({
        season: t.season,
        week: t.week,
        ownerId,
        pid,
        name: info.name,
        pos: info.pos,
        kind: t.type === "waiver" ? "waiver" : "free agent",
        beforeWeeks: before.length,
        beforePpg: bp === null ? null : r1(bp),
        afterWeeks: after.length,
        afterPpg: ap === null ? null : r1(ap),
        lift: bp !== null && ap !== null ? r1(ap - bp) : null,
        stint: r1(stint),
        missedWeeks,
        missedPts: r1(missedPts),
      });
    }
  }
  const by = new Map<string, Catch[]>();
  for (const c of catches) by.set(c.ownerId, [...(by.get(c.ownerId) ?? []), c]);
  const managers = [...by.entries()]
    .map(([ownerId, cs]) => {
      const known = cs.filter((c) => c.lift !== null);
      const graded = cs.filter((c) => c.afterWeeks >= 2);
      const good = graded.filter((c) => (c.afterPpg ?? 0) >= 8);
      return {
        ownerId,
        pickups: cs.length,
        known: known.length,
        avgBefore: r1(mean(known.map((c) => c.beforePpg ?? 0))),
        avgAfter: r1(mean(known.map((c) => c.afterPpg ?? 0))),
        avgLift: r1(mean(known.map((c) => c.lift ?? 0))),
        good: good.length,
        goodRate: graded.length ? good.length / graded.length : 0,
        small: known.length < 5,
      };
    })
    .sort((x, y) => Number(x.small) - Number(y.small) || y.avgLift - x.avgLift);
  const timed = catches.filter((c) => c.lift !== null && c.afterWeeks >= 2 && (c.afterPpg ?? 0) >= 8).sort((x, y) => (y.lift ?? 0) - (x.lift ?? 0)).slice(0, 12);
  const late = catches.filter((c) => (c.missedWeeks ?? 0) >= 1).sort((x, y) => y.missedPts - x.missedPts).slice(0, 10);

  const missed: MissedPickup[] = [];
  let missedSeason = 0;
  let missedThrough = 0;
  if (hasNfl()) {
    const { weekly, players, throughWeek } = allWeekly();
    missedSeason = nflSeason();
    missedThrough = Math.min(throughWeek, I.last.get(missedSeason) ?? 0);
    for (const [g, rows] of Object.entries(weekly)) {
      const info = players[g];
      if (!info || !SKILL.has(info.pos)) continue;
      const pid = sleeperIdOf(g);
      if (!pid) continue;
      let first: number | null = null;
      for (let w = 1; w <= missedThrough; w++)
        if (I.rostered.get(`${missedSeason}|${w}`)?.has(pid)) {
          first = w;
          break;
        }
      const end = first ?? missedThrough + 1;
      const hot = rows.filter((r) => r.w < end && r.w <= missedThrough && r.pts >= scoreLine(info.pos));
      if (hot.length < 2) continue;
      const owner = first ? rosterWeeks().find((r) => r.season === missedSeason && r.week === first && r.players.includes(pid))?.ownerId ?? null : null;
      missed.push({
        pid,
        name: info.name,
        pos: info.pos,
        team: rows[rows.length - 1]?.team ?? info.team,
        weeks: hot.length,
        pts: r1(hot.reduce((a, r) => a + r.pts, 0)),
        best: r1(Math.max(...hot.map((r) => r.pts))),
        grabbedBy: owner,
        grabbedWeek: first,
      });
    }
    missed.sort((x, y) => y.pts - x.pts);
  }
  return { catches: catches.length, managers, timed, late, missed: missed.slice(0, 15), missedSeason, missedThrough };
}

/* ---------- 3. panic meter ---------- */
const BIG_DROP: Record<string, number> = { QB: 70, RB: 40, WR: 40, TE: 40 }; // points in the 4 weeks after the drop
const LOW_START: Record<string, number> = { QB: 8, RB: 5, WR: 5, TE: 5 }; // "very low" weekly points
export type RegretDrop = { season: number; week: number; ownerId: string; pid: string; name: string; pos: string; next4: number; weeks: number };
export type HeldTooLong = { season: number; ownerId: string; pid: string; name: string; pos: string; from: number; to: number; weeks: number; pts: number };

export function panicMeter() {
  const I = idx();
  const regrets: RegretDrop[] = [];
  const drops = new Map<string, number>();
  for (const t of txs()) {
    if (t.type !== "waiver" && t.type !== "free_agent") continue;
    const last = I.last.get(t.season) ?? 0;
    for (const [pid, ownerId] of t.drops) {
      const info = playerInfo(pid);
      if (!SKILL.has(info.pos) || t.week + 3 > last || t.week < 1) continue;
      drops.set(ownerId, (drops.get(ownerId) ?? 0) + 1);
      let sum = 0;
      let weeks = 0;
      for (let w = t.week; w <= t.week + 3; w++) {
        const p = seen(t.season, w, pid);
        if (p !== undefined) {
          sum += p;
          if (p) weeks++;
        }
      }
      if (sum >= BIG_DROP[info.pos]) regrets.push({ season: t.season, week: t.week, ownerId, pid, name: info.name, pos: info.pos, next4: r1(sum), weeks });
    }
  }
  const stints = new Map<string, { season: number; ownerId: string; pid: string; weeks: { w: number; p: number }[] }>();
  // Only weeks the team actually played: a knocked-out team's frozen lineup is not a start.
  const played = new Set(getModel().games.flatMap((g) => [`${g.season}|${g.week}|${g.a.ownerId}`, `${g.season}|${g.week}|${g.b.ownerId}`]));
  for (const r of rosterWeeks()) {
    if (!played.has(`${r.season}|${r.week}|${r.ownerId}`)) continue;
    for (const pid of r.starters) {
      const info = playerInfo(pid);
      if (!SKILL.has(info.pos)) continue;
      const k = `${r.season}|${r.ownerId}|${pid}`;
      const s = stints.get(k) ?? { season: r.season, ownerId: r.ownerId, pid, weeks: [] };
      s.weeks.push({ w: r.week, p: r.pp[pid] ?? 0 });
      stints.set(k, s);
    }
  }
  const held: HeldTooLong[] = [];
  for (const s of stints.values()) {
    const info = playerInfo(s.pid);
    const low = LOW_START[info.pos];
    s.weeks.sort((x, y) => x.w - y.w);
    let run: { w: number; p: number }[] = [];
    const flush = () => {
      if (run.length >= 3)
        held.push({ season: s.season, ownerId: s.ownerId, pid: s.pid, name: info.name, pos: info.pos, from: run[0].w, to: run[run.length - 1].w, weeks: run.length, pts: r1(run.reduce((a, x) => a + x.p, 0)) });
      run = [];
    };
    for (const x of s.weeks) {
      if (x.p <= low && (!run.length || x.w === run[run.length - 1].w + 1)) run.push(x);
      else {
        flush();
        if (x.p <= low) run.push(x);
      }
    }
    flush();
  }
  const ids = new Set([...regrets.map((r) => r.ownerId), ...held.map((h) => h.ownerId), ...drops.keys()]);
  const managers = [...ids]
    .map((ownerId) => {
      const rg = regrets.filter((r) => r.ownerId === ownerId);
      const hl = held.filter((h) => h.ownerId === ownerId);
      const d = drops.get(ownerId) ?? 0;
      return {
        ownerId,
        drops: d,
        regrets: rg.length,
        regretRate: d ? rg.length / d : 0,
        pointsLeft: r1(rg.reduce((a, r) => a + r.next4, 0)),
        streaks: hl.length,
        score: rg.length * 2 + hl.length,
      };
    })
    .sort((x, y) => y.score - x.score || y.pointsLeft - x.pointsLeft);
  return {
    managers,
    hallDrops: [...regrets].sort((x, y) => y.next4 - x.next4).slice(0, 10),
    hallHeld: [...held].sort((x, y) => y.weeks - x.weeks || x.pts - y.pts).slice(0, 10),
    totals: { regrets: regrets.length, held: held.length },
  };
}

/* ---------- 4. draft receipts ---------- */
const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[.'’-]/g, " ")
    .replace(/\b(jr|sr|ii|iii|iv|v)\b/g, "")
    .replace(/\s+/g, " ")
    .trim();
export type Tag = "told you so" | "yikes" | null;
export type Receipt = { pick: number; round: number; ownerId: string; pid: string; name: string; pos: string; ref: number | null; gap: number | null; pts: number; posRank: number; tag: Tag };

export function draftReceipts(year: number) {
  const s = rawSnapshot().seasons.find((x: any) => Number(x.league.season) === year);
  const sv = seasonView(year);
  const draft = s?.drafts.find((d: any) => d.picks.length > 0);
  if (!draft) return null;
  const ownerOf: Record<number, string> = Object.fromEntries(s.rosters.map((x: any) => [x.roster_id, x.owner_id ?? `unowned-${x.roster_id}`]));
  const total = new Map<string, number>();
  for (const r of rosterWeeks().filter((x) => x.season === year && x.week < sv.playoffStart))
    for (const [pid, p] of Object.entries(r.pp)) total.set(pid, (total.get(pid) ?? 0) + p);
  const rankIn = new Map<string, number>();
  const byPos = new Map<string, [string, number][]>();
  for (const [pid, p] of total) {
    const pos = playerInfo(pid).pos;
    byPos.set(pos, [...(byPos.get(pos) ?? []), [pid, p]]);
  }
  for (const list of byPos.values()) list.sort((a, b) => b[1] - a[1]).forEach(([pid], i) => rankIn.set(pid, i + 1));
  const board = adpBoard(year);
  const adpList = board.year === year ? board.rows : [];
  const adpBy = new Map(adpList.map((p) => [norm(p.name), p]));
  const picks = draft.picks.map((p: any) => ({ pick: p.pick_no as number, round: p.round as number, ownerId: ownerOf[p.roster_id], pid: String(p.player_id) }));
  const skillPicks = picks.filter((p: { pid: string }) => SKILL.has(playerInfo(p.pid).pos));
  const adpOf = (pid: string) => {
    const i = playerInfo(pid);
    return adpBy.get(norm(i.name))?.adp ?? null;
  };
  const matched = skillPicks.filter((p: { pid: string }) => adpOf(p.pid) !== null).length;
  const mode: "adp" | "fallback" = adpList.length && matched >= skillPicks.length * 0.6 ? "adp" : "fallback";
  // fallback: the pick slot his position finish was worth (the Nth earliest pick spent at his position, N = his position rank)
  const slots = new Map<string, number[]>();
  for (const p of picks) {
    const pos = playerInfo(p.pid).pos;
    slots.set(pos, [...(slots.get(pos) ?? []), p.pick].sort((a, b) => a - b));
  }
  const all: Receipt[] = skillPicks.map((p: { pick: number; round: number; ownerId: string; pid: string }) => {
    const info = playerInfo(p.pid);
    const posRank = rankIn.get(p.pid) ?? (byPos.get(info.pos)?.length ?? 0) + 1;
    let ref: number | null;
    if (mode === "adp") ref = adpOf(p.pid);
    else {
      const sl = slots.get(info.pos) ?? [];
      ref = sl[Math.min(posRank, sl.length) - 1] ?? null;
    }
    return {
      ...p,
      name: info.name,
      pos: info.pos,
      ref,
      gap: ref === null ? null : r1(p.pick - ref),
      pts: r1(total.get(p.pid) ?? 0),
      posRank,
      tag: posRank <= 12 ? "told you so" : posRank > 24 ? "yikes" : null,
    };
  });
  const reachesOf = (xs: Receipt[], n: number) => xs.filter((x) => x.gap !== null && x.gap < 0).sort((a, b) => (a.gap ?? 0) - (b.gap ?? 0)).slice(0, n);
  // Steals: round 7 or later, taken at or after the market spot (when ADP is known), ranked by what they scored.
  const stealsOf = (xs: Receipt[], n: number) => xs.filter((x) => x.round >= 7 && (x.gap === null || x.gap >= 0)).sort((a, b) => b.pts - a.pts).slice(0, n);
  const owners = [...new Set(all.map((x) => x.ownerId))];
  const managers = owners
    .map((ownerId) => {
      const mine = all.filter((x) => x.ownerId === ownerId);
      const reaches = reachesOf(mine, 2);
      const steals = stealsOf(mine, 2);
      const listed = [...reaches, ...steals];
      return {
        ownerId,
        reaches,
        steals,
        toldYouSo: listed.filter((x) => x.tag === "told you so").length,
        yikes: listed.filter((x) => x.tag === "yikes").length,
      };
    })
    .sort((a, b) => b.toldYouSo - b.yikes - (a.toldYouSo - a.yikes));
  return {
    year,
    mode,
    partial: !sv.complete,
    throughWeek: sv.latestWeek,
    matched,
    total: skillPicks.length,
    managers,
    reaches: reachesOf(all, 10),
    steals: stealsOf(all, 10),
  };
}

/* ---------- 5. trade history tool ---------- */
export type HistPlayer = { n: string; p: string; g: number | null };
export type HistSide = { who: string; gets: HistPlayer[]; gives: HistPlayer[]; net: number };
export type HistTrade = { season: number; week: number; sides: [HistSide, HistSide] };
export type SlimPlayer = { id: string; name: string; pos: string; ppg: number };

export function tradeHistoryData() {
  const I = idx();
  const preGame = (pid: string, season: number, week: number): number | null => {
    const m = I.pts.get(`${season}|${pid}`);
    const now = [...(m?.entries() ?? [])].filter(([w, p]) => w < week && p !== 0).map(([, p]) => p);
    if (now.length) return r1(mean(now));
    const prev = [...(I.pts.get(`${season - 1}|${pid}`)?.values() ?? [])].filter((p) => p !== 0);
    return prev.length ? r1(mean(prev)) : null;
  };
  const hist: HistTrade[] = [];
  for (const t of txs()) {
    if (t.type !== "trade" || t.owners.length !== 2) continue;
    const last = I.last.get(t.season) ?? 0;
    const after = (pid: string) => {
      let sum = 0;
      for (let w = Math.max(t.week, 1); w <= last; w++) sum += seen(t.season, w, pid) ?? 0;
      return sum;
    };
    const side = (o: string): HistSide => {
      const gets = t.adds.filter(([, x]) => x === o).map(([p]) => p);
      const gives = t.drops.filter(([, x]) => x === o).map(([p]) => p);
      const hp = (pid: string): HistPlayer => ({ n: playerInfo(pid).name, p: playerInfo(pid).pos, g: preGame(pid, t.season, t.week) });
      return {
        who: manager(o).name,
        gets: gets.map(hp),
        gives: gives.map(hp),
        net: r1(gets.reduce((a, p) => a + after(p), 0) - gives.reduce((a, p) => a + after(p), 0)),
      };
    };
    const [a, b] = [side(t.owners[0]), side(t.owners[1])];
    if (a.gets.length && a.gives.length && b.gets.length && b.gives.length) hist.push({ season: t.season, week: t.week, sides: [a, b] });
  }
  const players: SlimPlayer[] = [];
  if (hasNfl()) {
    const { weekly, players: info } = allWeekly();
    for (const [g, rows] of Object.entries(weekly)) {
      const p = info[g];
      if (!p || !SKILL.has(p.pos) || rows.length < 3) continue;
      players.push({ id: g, name: p.name, pos: p.pos, ppg: r1(mean(rows.map((r) => r.pts))) });
    }
    players.sort((a, b) => b.ppg - a.ppg);
  }
  return { players, hist };
}

/* ---------- 6. keeper sheet ---------- */
export type KeeperRow = { name: string; pos: string; drafted: number; worth: number; surplus: number; ppg: number; adpRound: number | null };
export function keeperSheet() {
  const table = keeperTable();
  if (!table.length) return null;
  const year = getModel().current.year;
  const board = adpBoard(year);
  const adpBy = new Map((board.year === year ? board.rows : []).map((p) => [norm(p.name), p.adp]));
  const teams = table.map((k) => {
    const rows: KeeperRow[] = k.rows.map((r) => {
      const adp = adpBy.get(norm(r.name));
      return { name: r.name, pos: r.pos, drafted: r.drafted, worth: r.implied, surplus: r.surplus, ppg: r.ppg, adpRound: adp === undefined ? null : Math.ceil(adp / 12) };
    });
    const undrafted = rosterUsage(k.ownerId)
      .filter((l) => !rows.some((r) => r.name === l.name))
      .map((l) => ({ name: l.name, pos: l.pos, ppg: l.ppg }))
      .sort((a, b) => b.ppg - a.ppg);
    return { ownerId: k.ownerId, rows, undrafted };
  });
  const best = teams
    .flatMap((t) => t.rows.slice(0, 1).map((r) => ({ ownerId: t.ownerId, ...r })))
    .sort((a, b) => b.surplus - a.surplus || b.ppg - a.ppg);
  return { year, teams, best, adp: adpBy.size > 0 };
}
