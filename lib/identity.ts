// Manager identity: archetypes, draft DNA, collectible cards, lore pages and the quiz vector.
// Everything is computed at build time from measured league data.
import { getModel, isLeagueGame, manager, teamIn, type Game, type TeamSeason } from "./league";
import { draftLab, lineups, pickups, playerInfo, rawSnapshot, rosterWeeks, trades } from "./analytics";
import { careers } from "./stats";
import { goat, pairHistory } from "./lists";
import { draftVsAdp } from "./nfl";

/* eslint-disable @typescript-eslint/no-explicit-any */

const r1 = (n: number) => Math.round(n * 10) / 10;
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const sd = (xs: number[]) => {
  const m = mean(xs);
  return xs.length ? Math.sqrt(mean(xs.map((x) => (x - m) ** 2))) : 0;
};

/** Managers with real histories (skips empty or unowned rosters), active first then by name. */
export function identityIds(): string[] {
  const m = getModel();
  return careers()
    .map((c) => c.id)
    .filter((id) => m.managers[id] && !id.startsWith("unowned"))
    .sort((a, b) => Number(m.managers[b].active) - Number(m.managers[a].active) || m.managers[a].name.localeCompare(m.managers[b].name));
}

/* ---------- traits and archetypes ---------- */
export const TRAITS = [
  { key: "waivers", axis: "Waivers", label: "Waiver and free agent adds per season" },
  { key: "trades", axis: "Trades", label: "Trades per season" },
  { key: "lineup", axis: "Lineups", label: "Lineup efficiency" },
  { key: "reach", axis: "Draft reach", label: "Average picks taken earlier than market (ADP)" },
  { key: "boomBust", axis: "Boom or bust", label: "Week to week swing in points" },
  { key: "draftHits", axis: "Draft hits", label: "Points above expected per draft pick" },
] as const;
export type TraitKey = (typeof TRAITS)[number]["key"];

type Raw = Record<TraitKey, number | null>;

export type Archetype = { name: string; blurb: string };
const ARCHETYPES: (Archetype & { score: (z: Record<TraitKey, number>) => number })[] = [
  { name: "Waiver wire addict", blurb: "Lives on the waiver wire: adds players more often than the rest of the league.", score: (z) => z.waivers },
  { name: "Trade shark", blurb: "Always working the phones: trades more often than the rest of the league.", score: (z) => z.trades },
  { name: "Set and forget", blurb: "Drafts a team and lets it ride: adds and trades less, on balance, than the league.", score: (z) => -(z.waivers + z.trades) / 2 },
  { name: "Draft day gambler", blurb: "Reaches further ahead of market ADP than the rest of the league.", score: (z) => z.reach },
  { name: "Bench blunderer", blurb: "Setting the lineup is the weakest part of their game compared with the league.", score: (z) => -z.lineup },
  { name: "Lineup surgeon", blurb: "Sets lineups closer to perfect than the rest of the league.", score: (z) => z.lineup },
  { name: "Boom or bust", blurb: "Weekly scores swing more than the rest of the league's.", score: (z) => z.boomBust },
  { name: "Steady Eddie", blurb: "Weekly scores swing less than the rest of the league's.", score: (z) => -z.boomBust },
  { name: "Draft sage", blurb: "Draft picks outscore the players taken around them more often than the league's do.", score: (z) => z.draftHits },
];

export type Identity = {
  id: string;
  seasons: number;
  archetype: Archetype;
  raw: Raw;
  z: Record<TraitKey, number>;
  scaled: number[]; // 0 to 1 per trait in TRAITS order, scaled across the league
  evidence: { label: string; value: string; avg: string }[];
};

let identCache: Map<string, Identity> | null = null;

function rawTraits(): Map<string, Raw> {
  const ids = identityIds();
  const m = getModel();
  const seasonsOf = new Map(careers().map((c) => [c.id, c.seasons]));
  const adds = new Map<string, number>();
  for (const p of pickups().all) adds.set(p.ownerId, (adds.get(p.ownerId) ?? 0) + 1);
  const tradeCount = new Map<string, number>();
  for (const r of trades().rows) for (const s of r.sides) tradeCount.set(s.ownerId, (tradeCount.get(s.ownerId) ?? 0) + 1);

  const eff = new Map<string, number[]>();
  const hits = new Map<string, number[]>();
  const gaps = new Map<string, { net: number; n: number }>();
  for (const s of m.seasons) {
    for (const t of lineups(s.year).teams) if (t.weeks > 0) eff.set(t.ownerId, [...(eff.get(t.ownerId) ?? []), t.efficiency]);
    for (const g of draftLab(s.year)?.grades ?? []) hits.set(g.ownerId, [...(hits.get(g.ownerId) ?? []), g.avg]);
    for (const d of draftVsAdp(s.year)?.managers ?? []) {
      const cur = gaps.get(d.ownerId) ?? { net: 0, n: 0 };
      gaps.set(d.ownerId, { net: cur.net + d.net, n: cur.n + d.matched });
    }
  }
  const out = new Map<string, Raw>();
  for (const id of ids) {
    const n = seasonsOf.get(id) || 1;
    const g = gaps.get(id);
    const sds = m.seasons.map((s) => s.teams.find((t) => t.ownerId === id)?.weeklyStdev).filter((x): x is number => typeof x === "number" && x > 0);
    out.set(id, {
      waivers: (adds.get(id) ?? 0) / n,
      trades: (tradeCount.get(id) ?? 0) / n,
      lineup: eff.get(id)?.length ? mean(eff.get(id)!) : null,
      reach: g && g.n ? -g.net / g.n : null,
      boomBust: sds.length ? mean(sds) : null,
      draftHits: hits.get(id)?.length ? mean(hits.get(id)!) : null,
    });
  }
  return out;
}

const fmtTrait: Record<TraitKey, (v: number) => string> = {
  waivers: (v) => v.toFixed(1),
  trades: (v) => v.toFixed(1),
  lineup: (v) => `${(v * 100).toFixed(1)}%`,
  reach: (v) => `${v >= 0 ? "+" : ""}${v.toFixed(1)} picks`,
  boomBust: (v) => `${v.toFixed(1)} pts`,
  draftHits: (v) => `${v >= 0 ? "+" : ""}${v.toFixed(1)} pts`,
};

export function identities(): Map<string, Identity> {
  if (identCache) return identCache;
  const raws = rawTraits();
  const keys = TRAITS.map((t) => t.key);
  const stats = {} as Record<TraitKey, { m: number; s: number; lo: number; hi: number }>;
  const avgs = {} as Raw;
  for (const k of keys) {
    const xs = [...raws.values()].map((r) => r[k]).filter((x): x is number => x != null);
    stats[k] = { m: mean(xs), s: sd(xs) || 1, lo: Math.min(...xs), hi: Math.max(...xs) };
    avgs[k] = mean(xs);
  }
  const out = new Map<string, Identity>();
  for (const [id, raw] of raws) {
    const z = {} as Record<TraitKey, number>;
    const scaled: number[] = [];
    for (const k of keys) {
      const v = raw[k];
      const st = stats[k];
      z[k] = v == null ? 0 : (v - st.m) / st.s;
      scaled.push(v == null || st.hi === st.lo ? 0.5 : (v - st.lo) / (st.hi - st.lo));
    }
    const best = [...ARCHETYPES].sort((a, b) => b.score(z) - a.score(z))[0];
    out.set(id, {
      id,
      seasons: careers().find((c) => c.id === id)?.seasons ?? 0,
      archetype: { name: best.name, blurb: best.blurb },
      raw,
      z,
      scaled,
      evidence: TRAITS.map((t) => ({
        label: t.label,
        value: raw[t.key] == null ? "no data" : fmtTrait[t.key](raw[t.key]!),
        avg: fmtTrait[t.key](avgs[t.key]!),
      })),
    });
  }
  identCache = out;
  return out;
}

export function identityOf(id: string): Identity {
  return identities().get(id)!;
}

/** Slim payload for the client quiz: one 0 to 1 vector per manager. */
export function quizVectors() {
  return identityIds().map((id) => ({ id, name: manager(id).name, color: manager(id).color, v: identityOf(id).scaled.map((x) => Math.round(x * 100) / 100) }));
}

/* ---------- draft DNA ---------- */
export const BANDS = [
  { key: "early", label: "Rounds 1 to 3", test: (r: number) => r <= 3 },
  { key: "mid", label: "Rounds 4 to 8", test: (r: number) => r >= 4 && r <= 8 },
  { key: "late", label: "Round 9 and later", test: (r: number) => r >= 9 },
] as const;
export const DNA_POS = ["QB", "RB", "WR", "TE", "K/DEF"] as const;
const posGroup = (p: string) => (p === "K" || p === "DEF" ? "K/DEF" : (DNA_POS as readonly string[]).includes(p) ? p : null);

export type DraftDna = {
  id: string;
  picks: number;
  drafts: number;
  share: number[][]; // [band][position] as 0 to 1 within the band
  bandPicks: number[];
  reach: number | null; // positive = takes players earlier than market
  firstQb: number | null; // average round of first QB across drafts
  firstTe: number | null;
  twin: { id: string; sim: number } | null;
};

let dnaCache: DraftDna[] | null = null;
export function draftDna(): DraftDna[] {
  if (dnaCache) return dnaCache;
  const ids = identityIds();
  const snap = rawSnapshot();
  const rows = new Map(
    ids.map((id) => [id, { counts: BANDS.map(() => DNA_POS.map(() => 0)), firstQb: [] as number[], firstTe: [] as number[], picks: 0, drafts: 0 }]),
  );
  for (const s of snap.seasons) {
    const draft = s.drafts.find((d: any) => d.picks.length > 0);
    if (!draft) continue;
    const ownerOf: Record<number, string> = Object.fromEntries(s.rosters.map((x: any) => [x.roster_id, x.owner_id ?? `unowned-${x.roster_id}`]));
    const seen = new Set<string>();
    const firstQb = new Map<string, number>();
    const firstTe = new Map<string, number>();
    for (const p of draft.picks) {
      const id = ownerOf[p.roster_id];
      const row = rows.get(id);
      if (!row) continue;
      seen.add(id);
      const pos = playerInfo(String(p.player_id)).pos;
      if (pos === "QB" && !firstQb.has(id)) firstQb.set(id, p.round);
      if (pos === "TE" && !firstTe.has(id)) firstTe.set(id, p.round);
      const g = posGroup(pos);
      if (!g) continue;
      const b = BANDS.findIndex((x) => x.test(p.round));
      row.counts[b][DNA_POS.indexOf(g as any)]++;
      row.picks++;
    }
    for (const id of seen) {
      const row = rows.get(id)!;
      row.drafts++;
      if (firstQb.has(id)) row.firstQb.push(firstQb.get(id)!);
      if (firstTe.has(id)) row.firstTe.push(firstTe.get(id)!);
    }
  }
  const out: DraftDna[] = ids.map((id) => {
    const r = rows.get(id)!;
    const bandPicks = r.counts.map((c) => c.reduce((a, b) => a + b, 0));
    return {
      id,
      picks: r.picks,
      drafts: r.drafts,
      share: r.counts.map((c, i) => c.map((n) => (bandPicks[i] ? n / bandPicks[i] : 0))),
      bandPicks,
      reach: identityOf(id).raw.reach,
      firstQb: r.firstQb.length ? mean(r.firstQb) : null,
      firstTe: r.firstTe.length ? mean(r.firstTe) : null,
      twin: null,
    };
  });
  // Fingerprint = position shares per band, centered on the league mean so the match shows what is distinctive.
  const vec = out.map((d) => d.share.flat());
  const avg = vec[0]?.map((_, j) => mean(vec.map((v) => v[j]))) ?? [];
  const cen = vec.map((v) => v.map((x, j) => x - avg[j]));
  const cos = (a: number[], b: number[]) => {
    const na = Math.sqrt(a.reduce((s, x) => s + x * x, 0));
    const nb = Math.sqrt(b.reduce((s, x) => s + x * x, 0));
    return na && nb ? a.reduce((s, x, i) => s + x * b[i], 0) / (na * nb) : 0;
  };
  out.forEach((d, i) => {
    let best: { id: string; sim: number } | null = null;
    out.forEach((o, j) => {
      if (i === j) return;
      const sim = cos(cen[i], cen[j]);
      if (!best || sim > best.sim) best = { id: o.id, sim };
    });
    d.twin = best ? { id: (best as any).id, sim: Math.max(0, Math.round((best as any).sim * 100)) } : null;
  });
  dnaCache = out;
  return out;
}

/* ---------- cards ---------- */
export type Rarity = "common" | "rare" | "epic" | "legendary";
export const RARITY_STYLE: Record<Rarity, { label: string; border: string; glow: string; hex: string }> = {
  common: { label: "Common", border: "border-fog/40", glow: "", hex: "#9db0a3" },
  rare: { label: "Rare", border: "border-win/70", glow: "shadow-[0_0_24px_rgba(84,197,133,0.25)]", hex: "#54c585" },
  epic: { label: "Epic", border: "border-[#c58ae8]", glow: "shadow-[0_0_28px_rgba(197,138,232,0.35)]", hex: "#c58ae8" },
  legendary: { label: "Legendary", border: "border-bulb", glow: "shadow-[0_0_34px_rgba(243,182,58,0.45)]", hex: "#f3b63a" },
};

function rarityFor(rank: number | null): Rarity {
  if (rank == null) return "common";
  if (rank === 1) return "legendary";
  if (rank <= 3) return "epic";
  if (rank <= 7) return "rare";
  return "common";
}

type GameLine = { season: number; week: number; label: string | null; ownerId: string; oppId: string; points: number; oppPoints: number };
let linesCache: GameLine[] | null = null;
function gameLines(): GameLine[] {
  if (linesCache) return linesCache;
  const m = getModel();
  const done = m.games.filter((g: Game) => {
    if (!isLeagueGame(g)) return false;
    const s = m.seasons.find((x) => x.year === g.season)!;
    return s.complete || g.week <= s.latestWeek;
  });
  linesCache = done.flatMap((g) => [
    { season: g.season, week: g.week, label: g.label, ownerId: g.a.ownerId, oppId: g.b.ownerId, points: g.a.points, oppPoints: g.b.points },
    { season: g.season, week: g.week, label: g.label, ownerId: g.b.ownerId, oppId: g.a.ownerId, points: g.b.points, oppPoints: g.a.points },
  ]).filter((l) => l.points > 0);
  return linesCache;
}

let startedCache: Map<string, Map<string, { pts: number; weeks: number }>> | null = null;
function startedPoints() {
  if (startedCache) return startedCache;
  const out = new Map<string, Map<string, { pts: number; weeks: number }>>();
  for (const rw of rosterWeeks()) {
    const mine = out.get(rw.ownerId) ?? new Map();
    for (const pid of rw.starters) {
      const p = rw.pp[pid];
      if (p == null) continue;
      const cur = mine.get(pid) ?? { pts: 0, weeks: 0 };
      cur.pts += p;
      cur.weeks++;
      mine.set(pid, cur);
    }
    out.set(rw.ownerId, mine);
  }
  startedCache = out;
  return out;
}

function ownSeasons(id: string): TeamSeason[] {
  return getModel().seasons.flatMap((s) => s.teams.filter((t) => t.ownerId === id));
}

/** Best and worst seasons by wins, then points. Uses finished seasons when there are any. */
function bestWorstSeason(id: string) {
  const m = getModel();
  const done = ownSeasons(id).filter((t) => m.seasons.find((s) => s.year === t.season)!.complete);
  const list = done.length ? done : ownSeasons(id);
  // Seasons since 2023 have twice the decisions (median games), so compare win rates, not raw wins.
  const rate = (t: TeamSeason) => (t.wins + t.ties / 2) / Math.max(1, t.wins + t.losses + t.ties);
  const sorted = [...list].sort((a, b) => rate(b) - rate(a) || b.pf - a.pf);
  return { best: sorted[0], worst: sorted[sorted.length - 1] };
}

export function latestTeamName(id: string) {
  const list = ownSeasons(id);
  return list.length ? list[list.length - 1].teamName : manager(id).name;
}

export function cardOf(id: string) {
  const c = careers().find((x) => x.id === id)!;
  const g = goat();
  const idx = g.findIndex((x) => x.c.id === id);
  const rank = idx >= 0 ? idx + 1 : null;
  const { best } = bestWorstSeason(id);
  const bestWeek = [...gameLines().filter((l) => l.ownerId === id)].sort((a, b) => b.points - a.points)[0] ?? null;
  const sig = [...(startedPoints().get(id) ?? new Map()).entries()].sort((a, b) => b[1].pts - a[1].pts)[0];
  const info = sig ? playerInfo(sig[0]) : null;
  return {
    id,
    name: manager(id).name,
    color: manager(id).color,
    avatar: manager(id).avatar,
    teamName: latestTeamName(id),
    archetype: identityOf(id).archetype.name,
    rank,
    rarity: rarityFor(rank),
    record: `${c.wins}-${c.losses}${c.ties ? `-${c.ties}` : ""}`,
    winPct: c.winPct,
    titles: c.titles,
    playoffs: c.playoffs,
    seasons: c.seasons,
    bestSeason: best ? { season: best.season, record: `${best.wins}-${best.losses}${best.ties ? `-${best.ties}` : ""}`, teamName: best.teamName } : null,
    bestWeek: bestWeek ? { points: bestWeek.points, season: bestWeek.season, week: bestWeek.week } : null,
    signature: sig && info ? { name: info.name, pos: info.pos, pts: r1(sig[1].pts), weeks: sig[1].weeks } : null,
  };
}
export type CardData = ReturnType<typeof cardOf>;

/* ---------- lore ---------- */
export function lore(id: string) {
  const m = getModel();
  const seasons = m.seasons
    .map((s) => ({ s, t: teamIn(s.year, id) }))
    .filter((x): x is { s: (typeof m.seasons)[number]; t: TeamSeason } => !!x.t)
    .map(({ s, t }) => ({
      year: s.year,
      teamName: t.teamName,
      record: `${t.wins}-${t.losses}${t.ties ? `-${t.ties}` : ""}`,
      rank: t.rank,
      pf: t.pf,
      finish: s.complete ? t.finish : null,
      madePlayoffs: t.madePlayoffs,
      complete: s.complete,
    }));
  const { best, worst } = bestWorstSeason(id);

  let tradeWin: { season: number; gets: string[]; gives: string[]; net: number } | null = null;
  for (const r of trades().rows)
    for (const side of r.sides)
      if (side.ownerId === id && r.winner === id && (!tradeWin || side.net > tradeWin.net)) tradeWin = { season: r.season, gets: side.gets, gives: side.gives, net: side.net };

  const pick = pickups().all.filter((p) => p.ownerId === id).sort((a, b) => b.started - a.started)[0] ?? null;
  const pickup = pick ? { name: playerInfo(pick.pid).name, pos: playerInfo(pick.pid).pos, season: pick.season, started: pick.started, weeks: pick.weeksStarted } : null;

  let draftPick: { year: number; round: number; pick: number; name: string; pos: string; value: number } | null = null;
  for (const s of m.seasons)
    for (const g of draftLab(s.year)?.grades ?? [])
      if (g.ownerId === id && g.best && (!draftPick || g.best.value > draftPick.value))
        draftPick = { year: s.year, round: g.best.round, pick: g.best.pick, name: g.best.name, pos: g.best.pos, value: g.best.value };

  const worstLoss = gameLines()
    .filter((l) => l.ownerId === id && l.points < l.oppPoints)
    .sort((a, b) => b.oppPoints - b.points - (a.oppPoints - a.points))[0] ?? null;

  const opponents = Object.keys(m.managers).filter((o) => o !== id && !o.startsWith("unowned"));
  const rival = opponents
    .map((o) => ({ o, h: pairHistory(id, o) }))
    .filter((x) => x.h.meetings.length)
    .sort((a, b) => b.h.feud - a.h.feud)[0];

  return {
    seasons,
    best,
    worst,
    tradeWin,
    pickup,
    draftPick,
    worstLoss: worstLoss ? { ...worstLoss, oppName: manager(worstLoss.oppId).name } : null,
    rival: rival ? { id: rival.o, wins: rival.h.aWins, losses: rival.h.bWins, ties: rival.h.ties, games: rival.h.meetings.length, feud: rival.h.feud } : null,
  };
}
