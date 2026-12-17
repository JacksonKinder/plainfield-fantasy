// The Plainfield Gazette: a newspaper front page for every scored week.
// Every headline and sentence is written from templates filled with computed numbers. Nothing is invented.
import { getModel, isLeagueGame, manager, season as seasonView, teamIn, type Game } from "./league";
import { playerInfo, rawSnapshot, rosterWeeks } from "./analytics";
import { newsletterParams, scoredWeeks } from "./keepsake";
import { weekSnapshots, type SnapRow } from "./series";
import { f1, f2, rec } from "./format";

/* eslint-disable @typescript-eslint/no-explicit-any */
const tn = (year: number, id: string) => teamIn(year, id)?.teamName ?? manager(id).name;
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
const ord = (n: number) => {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
};
/** Win chances are shown and compared as whole percents, so a shown number always matches its bucket. */
const pc = (p: number) => Math.round(p * 100);

/** Weeks of scores each team needs before the model gives a win chance. */
export const MIN_WEEKS = 3;
/** A winner whose pre-week win chance was below this percent counts as an upset. */
export const UPSET_BELOW = 35;

/* ---------- win chance model (no lookahead) ---------- */
// Same formula as teamParams in lib/series.ts, but only reads regular season weeks up to and including `through`.
function phi(z: number) {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989423 * Math.exp((-z * z) / 2);
  const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return z > 0 ? 1 - p : p;
}

type Param = { m: number; sd: number; n: number };

function modelThrough(year: number, through: number): Map<string, Param> {
  const s = seasonView(year);
  const rws = rosterWeeks().filter((r) => r.season === year && r.week < s.playoffStart && r.week <= through);
  const out = new Map<string, Param>();
  for (const t of s.teams) {
    const pts = rws.filter((r) => r.ownerId === t.ownerId).sort((a, b) => a.week - b.week).map((r) => r.points);
    if (!pts.length) continue;
    out.set(t.ownerId, { m: 0.5 * mean(pts) + 0.5 * mean(pts.slice(-6)), sd: Math.max(18, sd(pts)), n: pts.length });
  }
  return out;
}

/** Chance that `a` beats `b`, or null when either team has fewer than MIN_WEEKS weeks of scores. */
function chance(model: Map<string, Param>, a: string, b: string): number | null {
  const A = model.get(a), B = model.get(b);
  if (!A || !B || A.n < MIN_WEEKS || B.n < MIN_WEEKS) return null;
  return phi((A.m - B.m) / Math.sqrt(A.sd ** 2 + B.sd ** 2));
}

/* ---------- games of one week ---------- */
function weekGames(year: number, week: number): Game[] {
  return getModel().games.filter((g) => g.season === year && g.week === week && isLeagueGame(g) && g.a.points + g.b.points > 0);
}

function roundOf(gs: Game[]): string {
  if (gs.some((g) => g.label === "Championship")) return "Championship";
  if (gs.some((g) => g.label === "Semifinals")) return "Semifinals";
  if (gs.some((g) => g.label === "Wild card")) return "Wild card round";
  return "Regular season";
}

const winnerOf = (g: Game) => (g.a.points > g.b.points ? { w: g.a, l: g.b } : g.b.points > g.a.points ? { w: g.b, l: g.a } : null);

/* ---------- lead story ---------- */
export type Lead = { kind: "title" | "elimination" | "upset" | "high"; rule: string; headline: string; body: string[] };

function regularFinal(year: number): SnapRow[] {
  const snaps = weekSnapshots(year);
  return snaps[snaps.length - 1]?.rows ?? [];
}

export function leadStory(year: number, week: number): Lead {
  const gs = weekGames(year, week);
  const pre = modelThrough(year, week - 1);
  const t = (id: string) => tn(year, id);
  const chanceLine = (w: string, l: string) => {
    const p = chance(pre, w, l);
    return p == null ? [] : [`Before the week, the win chance model gave ${t(w)} a ${pc(p)}% chance.`];
  };

  // 1. A title game, else a playoff elimination (the closest one if there are several).
  const decided = gs.filter((g) => g.kind === "playoff" && winnerOf(g));
  const title = decided.find((g) => g.label === "Championship");
  const elim = [...decided].sort((a, b) => Math.abs(a.a.points - a.b.points) - Math.abs(b.a.points - b.b.points))[0];
  const big = title ?? elim;
  if (big) {
    const { w, l } = winnerOf(big)!;
    const final = regularFinal(year);
    const row = (id: string) => final.find((r) => r.ownerId === id);
    const margin = `${f2(w.points)} to ${f2(l.points)}`;
    if (title) {
      const r = row(w.ownerId);
      return {
        kind: "title",
        rule: "The championship game",
        headline: `${year} title goes to ${t(w.ownerId)}`,
        body: [
          `${t(w.ownerId)} beat ${t(l.ownerId)} ${margin} in the championship game, a margin of ${f2(w.points - l.points)} points.`,
          ...(r ? [`${t(w.ownerId)} finished the regular season ${ord(r.rank)} at ${rec(r.w, r.l, r.t)}.`] : []),
          ...chanceLine(w.ownerId, l.ownerId),
        ],
      };
    }
    const r = row(l.ownerId);
    const semis = big.label === "Semifinals";
    return {
      kind: "elimination",
      rule: decided.length > 1 ? "A playoff elimination (the closest of the week)" : "A playoff elimination",
      headline: semis ? `Into the final: ${t(w.ownerId)} over ${t(l.ownerId)}` : `Season over for ${t(l.ownerId)}`,
      body: [
        `${t(w.ownerId)} beat ${t(l.ownerId)} ${margin} in the ${semis ? "semifinals" : "wild card round"}, a margin of ${f2(w.points - l.points)} points.`,
        ...(r ? [`The loss ends the title run for ${t(l.ownerId)}, who finished the regular season ${ord(r.rank)} at ${rec(r.w, r.l, r.t)}.`] : []),
        ...chanceLine(w.ownerId, l.ownerId),
      ],
    };
  }

  // 2. The biggest upset by pre-week win chance.
  const upsets = gs
    .map((g) => ({ g, res: winnerOf(g) }))
    .filter((x) => x.res)
    .map((x) => ({ ...x.res!, p: chance(pre, x.res!.w.ownerId, x.res!.l.ownerId) }))
    .filter((x): x is typeof x & { p: number } => x.p != null && pc(x.p) < UPSET_BELOW)
    .sort((a, b) => a.p - b.p || b.w.points - b.l.points - (a.w.points - a.l.points));
  if (upsets.length) {
    const { w, l, p } = upsets[0];
    return {
      kind: "upset",
      rule: "The biggest upset of the week",
      headline: `Stunner: ${t(w.ownerId)} over ${t(l.ownerId)}`,
      body: [
        `Before the week, the win chance model gave ${t(w.ownerId)} a ${pc(p)}% chance against ${t(l.ownerId)}.`,
        `${t(w.ownerId)} won anyway, ${f2(w.points)} to ${f2(l.points)}.`,
        `The model expected about ${f1(pre.get(w.ownerId)!.m)} points from ${t(w.ownerId)} and ${f1(pre.get(l.ownerId)!.m)} from ${t(l.ownerId)}.`,
      ],
    };
  }

  // 3. The week's high score.
  const sides = gs.flatMap((g) => [
    { me: g.a, opp: g.b },
    { me: g.b, opp: g.a },
  ]);
  const top = [...sides].sort((a, b) => b.me.points - a.me.points)[0];
  const med = median(sides.map((x) => x.me.points));
  const { me, opp } = top;
  return {
    kind: "high",
    rule: "The high score of the week",
    headline: `Top score of the week: ${t(me.ownerId)} with ${f2(me.points)}`,
    body: [
      `${t(me.ownerId)} scored ${f2(me.points)}, the most of any team in week ${week}.`,
      me.points > opp.points
        ? `That beat ${t(opp.ownerId)}, who scored ${f2(opp.points)}.`
        : me.points < opp.points
          ? `It still lost to ${t(opp.ownerId)}, who scored ${f2(opp.points)}.`
          : `It tied ${t(opp.ownerId)}.`,
      `The week's median score was ${f2(med)}, so that was ${f2(me.points - med)} points above the middle of the league.`,
    ],
  };
}

/* ---------- the rest of the front page ---------- */
export type BoxScore = { label: string | null; aId: string; bId: string; aPts: number; bPts: number };
export type MedianRow = { ownerId: string; pts: number; result: "W" | "L" | "T" };
export type Ad = { ownerId: string; pid: string; name: string; pos: string; via: "waiver" | "free agent"; bid: number | null };
export type Obit = { ownerId: string; pid: string; name: string; pos: string; weeks: number; pts: number };
export type Deal = { sides: { ownerId: string; gets: string[] }[] };
export type Forecast = { aId: string; bId: string; favId: string; pct: number; condition: string };
export type EditionRef = { year: number; week: number };

export type Edition = {
  year: number;
  week: number;
  round: string;
  playoff: boolean;
  lead: Lead;
  games: BoxScore[];
  median: { value: number; rows: MedianRow[] } | null;
  standings: { title: string; note: string | null; rows: SnapRow[] };
  ads: Ad[];
  obits: Obit[];
  deals: Deal[];
  weather: { week: number; round: string; rows: Forecast[] } | { week: null; reason: string };
  prev: EditionRef | null;
  next: EditionRef | null;
};

export function condition(pct: number): string {
  if (pct >= 85) return "Heat wave";
  if (pct >= 70) return "Sunny";
  if (pct >= 55) return "Partly cloudy";
  return "Fog, anyone's game";
}

export function gazetteParams(): { year: string; week: string }[] {
  return newsletterParams();
}

function rawSeason(year: number): any {
  return rawSnapshot().seasons.find((x: any) => Number(x.league.season) === year);
}

/** Next week's league matchups: the playoff bracket from the playoff start on, the weekly schedule before it. */
function nextPairs(year: number, week: number): { a: string; b: string; label: string | null }[] {
  const s = seasonView(year);
  const next = week + 1;
  if (next >= s.playoffStart)
    return s.bracket
      .filter((g) => g.week === next && g.slots.every((x) => x.ownerId) && isLeagueGame({ kind: "playoff", label: g.label }))
      .map((g) => ({ a: g.slots[0].ownerId!, b: g.slots[1].ownerId!, label: g.label }));
  const raw = rawSeason(year);
  const ownerOf: Record<number, string> = Object.fromEntries(raw.rosters.map((r: any) => [r.roster_id, r.owner_id ?? `unowned-${r.roster_id}`]));
  const by = new Map<number, number[]>();
  for (const x of raw.matchups[next] ?? []) if (x.matchup_id != null) by.set(x.matchup_id, [...(by.get(x.matchup_id) ?? []), x.roster_id]);
  return [...by.values()].filter((p) => p.length === 2).map((p) => ({ a: ownerOf[p[0]], b: ownerOf[p[1]], label: null }));
}

/** Consecutive weeks a player sat on a roster, ending at the drop week or the week before it, and his points in those weeks. */
function tenure(year: number, rosterId: number, pid: string, week: number): { weeks: number; pts: number } {
  const on = new Map(
    rosterWeeks()
      .filter((r) => r.season === year && r.rosterId === rosterId && r.week <= week && r.players.includes(pid))
      .map((r) => [r.week, r.pp[pid] ?? 0]),
  );
  let w = on.has(week) ? week : week - 1;
  let weeks = 0, pts = 0;
  while (on.has(w)) {
    weeks++;
    pts += on.get(w)!;
    w--;
  }
  return { weeks, pts: Math.round(pts * 100) / 100 };
}

export function edition(year: number, week: number): Edition {
  const s = seasonView(year);
  const gs = weekGames(year, week);
  const playoff = week >= s.playoffStart;

  let medianGame: Edition["median"] = null;
  if (s.hasMedian && !playoff) {
    const pts = gs.flatMap((g) => [g.a, g.b]);
    const value = median(pts.map((x) => x.points));
    medianGame = {
      value,
      rows: pts
        .map((x) => ({ ownerId: x.ownerId, pts: x.points, result: (x.points > value ? "W" : x.points < value ? "L" : "T") as MedianRow["result"] }))
        .sort((a, b) => b.pts - a.pts),
    };
  }

  const snaps = weekSnapshots(year);
  const snap = playoff ? snaps[snaps.length - 1] : [...snaps].reverse().find((x) => x.week <= week);
  const standings = playoff
    ? {
        title: "Final regular season standings",
        note: `The playoffs do not change these. This is how the table stood after week ${snap?.week}, the last regular season week.`,
        rows: snap?.rows ?? [],
      }
    : { title: `Standings after week ${week}`, note: null, rows: snap?.rows ?? [] };

  const raw = rawSeason(year);
  const ownerOf: Record<number, string> = Object.fromEntries(raw.rosters.map((r: any) => [r.roster_id, r.owner_id ?? `unowned-${r.roster_id}`]));
  const txs: any[] = [...(raw.transactions[week] ?? [])].filter((t) => t.status === "complete").sort((a, b) => a.created - b.created);
  const ads: Ad[] = [];
  const obits: Obit[] = [];
  const deals: Deal[] = [];
  for (const t of txs) {
    if (t.type === "waiver" || t.type === "free_agent") {
      for (const [pid, rid] of Object.entries<number>(t.adds ?? {})) {
        const p = playerInfo(pid);
        ads.push({ ownerId: ownerOf[rid], pid, name: p.name, pos: p.pos, via: t.type === "waiver" ? "waiver" : "free agent", bid: t.settings?.waiver_bid ?? null });
      }
      for (const [pid, rid] of Object.entries<number>(t.drops ?? {})) {
        const p = playerInfo(pid);
        obits.push({ ownerId: ownerOf[rid], pid, name: p.name, pos: p.pos, ...tenure(year, rid, pid, week) });
      }
    } else if (t.type === "trade") {
      deals.push({
        sides: (t.roster_ids as number[]).map((rid) => ({
          ownerId: ownerOf[rid],
          gets: [
            ...Object.entries<number>(t.adds ?? {}).filter(([, to]) => to === rid).map(([pid]) => `${playerInfo(pid).name} (${playerInfo(pid).pos})`),
            ...(t.draft_picks ?? []).filter((d: any) => d.owner_id === rid).map((d: any) => `${d.season} round ${d.round} pick`),
          ],
        })),
      });
    }
  }

  const pairs = nextPairs(year, week);
  let weather: Edition["weather"];
  if (!pairs.length)
    weather = {
      week: null,
      reason: seasonView(year).complete && week >= seasonView(year).latestWeek
        ? "The season ended this week, so there is no next week to forecast."
        : "Next week's matchups are not set yet, so there is nothing to forecast.",
    };
  else {
    const model = modelThrough(year, week);
    const rows: Forecast[] = [];
    for (const p of pairs) {
      const c = chance(model, p.a, p.b);
      if (c == null) continue;
      const favA = c >= 0.5;
      const pct = pc(favA ? c : 1 - c);
      rows.push({ aId: p.a, bId: p.b, favId: favA ? p.a : p.b, pct, condition: condition(pct) });
    }
    weather = rows.length
      ? { week: week + 1, round: week + 1 >= s.playoffStart ? (pairs[0].label === "Wild card" ? "Wild card round" : (pairs[0].label ?? "Playoffs")) : "Regular season", rows }
      : { week: null, reason: `The forecast starts once every team has ${MIN_WEEKS} weeks of scores.` };
  }

  const list = gazetteParams().map((x) => ({ year: Number(x.year), week: Number(x.week) }));
  const i = list.findIndex((x) => x.year === year && x.week === week);

  return {
    year,
    week,
    round: roundOf(gs),
    playoff,
    lead: leadStory(year, week),
    games: gs.map((g) => ({ label: g.label, aId: g.a.ownerId, bId: g.b.ownerId, aPts: g.a.points, bPts: g.b.points })),
    median: medianGame,
    standings,
    ads,
    obits,
    deals,
    weather,
    prev: i > 0 ? list[i - 1] : null,
    next: i >= 0 && i < list.length - 1 ? list[i + 1] : null,
  };
}

/* ---------- archive ---------- */
export function archive(): { year: number; editions: { week: number; round: string; headline: string }[] }[] {
  return getModel().seasons.map((s) => ({
    year: s.year,
    editions: scoredWeeks(s.year).map((w) => ({ week: w, round: roundOf(weekGames(s.year, w)), headline: leadStory(s.year, w).headline })),
  }));
}
