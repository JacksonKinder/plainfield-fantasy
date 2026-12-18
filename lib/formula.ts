// Title formula (what playoff and title teams look like) and round value (what each draft round returns by position).
// Regular season only, computed at build time from data/snapshot.json.
import { getModel, isFinalWeek, season as seasonView } from "./league";
import { playerInfo, rawSnapshot, rosterWeeks } from "./analytics";

/* eslint-disable @typescript-eslint/no-explicit-any */

const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const sd = (xs: number[]) => {
  const m = mean(xs);
  return xs.length ? Math.sqrt(mean(xs.map((x) => (x - m) ** 2))) : 0;
};

const OFF = ["BN", "IR", "TAXI"];
export const SLOT_GROUPS = ["QB", "RB", "WR", "TE", "FLEX", "K", "DEF"] as const;
export type SlotGroup = (typeof SLOT_GROUPS)[number];
export const FLEX_POS = ["RB", "WR", "TE"] as const;
export const DRAFT_POS = ["RB", "WR", "QB", "TE"] as const;

/** A regular-season week that was actually played: before the playoffs, with points on the board. */
const played = (wk: string, list: any[], playoffStart: number) => Number(wk) < playoffStart && list.some((m) => m.points > 0);

/* ---------- title formula ---------- */
export type Finish = "champion" | "runnerUp" | "playoff" | "out";

export type TeamTraits = {
  year: number;
  ownerId: string;
  teamName: string;
  rank: number;
  finish: Finish;
  playoff: boolean;
  early: boolean; // 2022 and 2023: one FLEX plus DEF
  weeks: number;
  starterPts: number;
  slot: Record<SlotGroup, number>; // share of starting points
  flex: Record<(typeof FLEX_POS)[number], number>; // share of filled FLEX starts
  star: number; // share of starting points from the top 3 scorers
  depth: number; // bench points per week
  draft: Record<(typeof DRAFT_POS)[number], number>; // picks in rounds 1 to 3
};

export type Trait = { key: string; label: string; kind: "share" | "points" | "count"; get: (t: TeamTraits) => number | null };

export const TRAITS: Trait[] = [
  ...SLOT_GROUPS.map((g): Trait => ({ key: `slot-${g}`, label: `${g} share of starting points`, kind: "share", get: (t) => (g === "DEF" && !t.early ? null : t.slot[g]) })),
  ...FLEX_POS.map((p): Trait => ({ key: `flex-${p}`, label: `FLEX starts filled by a ${p}`, kind: "share", get: (t) => t.flex[p] })),
  { key: "star", label: "Star power", kind: "share", get: (t) => t.star },
  { key: "depth", label: "Depth (bench points per week)", kind: "points", get: (t) => t.depth },
  ...DRAFT_POS.map((p): Trait => ({ key: `draft-${p}`, label: `${p}s drafted in rounds 1 to 3`, kind: "count", get: (t) => t.draft[p] })),
];

export const FINISH_LABEL: Record<Finish, string> = {
  champion: "Champions",
  runnerUp: "Runners-up",
  playoff: "Other playoff teams",
  out: "Non-playoff teams",
};

export function titleFormula() {
  const raw = rawSnapshot();
  const teams: TeamTraits[] = [];
  // Era tallies, one entry per team-week.
  const defPts: number[] = [];
  const flexEarly: number[] = [];
  const flexLate: [number, number][] = [];
  const fill = { early: { RB: 0, WR: 0, TE: 0, other: 0 }, late: { RB: 0, WR: 0, TE: 0, other: 0 } };

  for (const s of raw.seasons) {
    const year = Number(s.league.season);
    const sv = seasonView(year);
    const live: string[] = s.league.roster_positions.filter((p: string) => !OFF.includes(p));
    const early = live.includes("DEF");
    const ownerOf: Record<number, string> = Object.fromEntries(s.rosters.map((x: any) => [x.roster_id, x.owner_id ?? `unowned-${x.roster_id}`]));
    const acc = new Map<number, { weeks: number; slot: Record<SlotGroup, number>; flex: Record<string, number>; byPlayer: Map<string, number>; bench: number }>();
    for (const [wk, list] of Object.entries<any[]>(s.matchups)) {
      if (!played(wk, list, sv.playoffStart) || !isFinalWeek(sv.year, Number(wk))) continue;
      for (const m of list) {
        const a = acc.get(m.roster_id) ?? {
          weeks: 0,
          slot: Object.fromEntries(SLOT_GROUPS.map((g) => [g, 0])) as Record<SlotGroup, number>,
          flex: { RB: 0, WR: 0, TE: 0, other: 0 },
          byPlayer: new Map<string, number>(),
          bench: 0,
        };
        acc.set(m.roster_id, a);
        a.weeks++;
        const pp: Record<string, number> = m.players_points ?? {};
        const starters: string[] = m.starters ?? [];
        const flexWeek: number[] = [];
        live.forEach((slot, i) => {
          const pid = starters[i];
          const filled = !!pid && pid !== "0";
          const pts = filled ? (pp[pid] ?? 0) : 0;
          a.slot[slot as SlotGroup] += pts;
          if (filled) a.byPlayer.set(pid, (a.byPlayer.get(pid) ?? 0) + pts);
          if (slot === "FLEX") {
            flexWeek.push(pts);
            if (filled) {
              const pos = playerInfo(pid).pos;
              const k = (FLEX_POS as readonly string[]).includes(pos) ? pos : "other";
              a.flex[k]++;
              fill[early ? "early" : "late"][k as "RB"]++;
            }
          }
          if (slot === "DEF") defPts.push(pts);
        });
        if (early) flexEarly.push(flexWeek[0]);
        else flexLate.push([flexWeek[0], flexWeek[1]]);
        const on = new Set(starters);
        for (const pid of m.players ?? []) if (!on.has(pid)) a.bench += pp[pid] ?? 0;
      }
    }

    const draft = s.drafts.find((d: any) => d.picks.length > 0);
    for (const [rid, a] of acc) {
      const t = sv.teams.find((x) => x.rosterId === rid)!;
      const ownerId = ownerOf[rid];
      const total = SLOT_GROUPS.reduce((n, g) => n + a.slot[g], 0);
      const top3 = [...a.byPlayer.values()].sort((x, y) => y - x).slice(0, 3).reduce((n, x) => n + x, 0);
      const flexN = a.flex.RB + a.flex.WR + a.flex.TE + a.flex.other;
      const early3 = (draft?.picks ?? []).filter((p: any) => p.roster_id === rid && p.round <= 3).map((p: any) => playerInfo(String(p.player_id)).pos);
      teams.push({
        year,
        ownerId,
        teamName: t.teamName,
        rank: t.rank,
        finish: ownerId === sv.champion ? "champion" : ownerId === sv.runnerUp ? "runnerUp" : t.madePlayoffs ? "playoff" : "out",
        playoff: t.madePlayoffs,
        early,
        weeks: a.weeks,
        starterPts: total,
        slot: Object.fromEntries(SLOT_GROUPS.map((g) => [g, total ? a.slot[g] / total : 0])) as Record<SlotGroup, number>,
        flex: Object.fromEntries(FLEX_POS.map((p) => [p, flexN ? a.flex[p] / flexN : 0])) as TeamTraits["flex"],
        star: total ? top3 / total : 0,
        depth: a.bench / a.weeks,
        draft: Object.fromEntries(DRAFT_POS.map((p) => [p, early3.filter((x: string) => x === p).length])) as TeamTraits["draft"],
      });
    }
  }
  teams.sort((a, b) => a.year - b.year || a.rank - b.rank);

  // Group averages for every trait.
  const finishes: Finish[] = ["champion", "runnerUp", "playoff", "out"];
  const vals = (rows: TeamTraits[], tr: Trait) => rows.map(tr.get).filter((v): v is number => v != null);
  const groups = finishes.map((f) => ({ finish: f, label: FINISH_LABEL[f], n: teams.filter((t) => t.finish === f).length }));
  const profile = TRAITS.map((tr) => ({
    trait: tr,
    byGroup: finishes.map((f) => mean(vals(teams.filter((t) => t.finish === f), tr))),
    all: mean(vals(teams, tr)),
  }));

  // The formula: playoff teams against the rest, ranked by standardized difference.
  const ranked = TRAITS.map((tr) => {
    const inV = vals(teams.filter((t) => t.playoff), tr);
    const outV = vals(teams.filter((t) => !t.playoff), tr);
    const all = vals(teams, tr);
    const spread = sd(all);
    const d = spread ? (mean(inV) - mean(outV)) / spread : 0;
    const n1 = inV.length, n2 = outV.length;
    // Rough standard error of a standardized difference for two groups of these sizes.
    const se = Math.sqrt((n1 + n2) / (n1 * n2) + (d * d) / (2 * (n1 + n2)));
    return {
      trait: tr,
      playoffMean: mean(inV),
      restMean: mean(outV),
      champMean: mean(vals(teams.filter((t) => t.finish === "champion"), tr)),
      champN: vals(teams.filter((t) => t.finish === "champion"), tr).length,
      spread,
      d,
      se,
      n1,
      n2,
    };
  }).sort((a, b) => Math.abs(b.d) - Math.abs(a.d));

  const lateFlex1 = flexLate.map((x) => x[0]);
  const lateFlex2 = flexLate.map((x) => x[1]);
  const share = (f: { RB: number; WR: number; TE: number; other: number }) => {
    const n = f.RB + f.WR + f.TE + f.other;
    return { RB: f.RB / n, WR: f.WR / n, TE: f.TE / n, other: f.other / n, n };
  };
  const md = getModel();
  const scoring = (y: number) => md.seasons.find((x) => x.year === y)?.scoring ?? {};
  const s23 = scoring(2023), s24 = scoring(2024);
  const scoringSame = [...new Set([...Object.keys(s23), ...Object.keys(s24)])].every((k) => s23[k] === s24[k]);

  return {
    teams,
    groups,
    profile,
    formula: ranked.slice(0, 5),
    titles: teams.filter((t) => t.finish === "champion").length,
    era: {
      def: mean(defPts),
      defWeeks: defPts.length,
      flexEarly: mean(flexEarly),
      flex1: mean(lateFlex1),
      flex2: mean(lateFlex2),
      flexLow: mean(flexLate.map(([a, b]) => Math.min(a, b))),
      lateWeeks: flexLate.length,
      fillEarly: share(fill.early),
      fillLate: share(fill.late),
      scoringSame,
    },
  };
}

/* ---------- round value ---------- */
export const VALUE_POS = ["QB", "RB", "WR", "TE"] as const;
export type ValuePos = (typeof VALUE_POS)[number];
const HIT_LINE: Record<ValuePos, number> = { QB: 12, RB: 24, WR: 24, TE: 12 };
export const POS_COLOR: Record<ValuePos, string> = { QB: "#ff8433", RB: "#3df0b0", WR: "#6fb7e8", TE: "#ff7a93" };
export const POOLED = [2022, 2023, 2024, 2025];
export const MIN_PICKS = 3;

export type ValuePick = { year: number; round: number; pick: number; pid: string; pos: string; keeper: boolean; games: number; total: number; ppg: number; hit: boolean };
export type Cell = { n: number; ppg: number | null; hit: number | null };

function cells(picks: ValuePick[]): Cell[][] {
  return Array.from({ length: 15 }, (_, i) =>
    VALUE_POS.map((pos) => {
      const ps = picks.filter((p) => p.round === i + 1 && p.pos === pos);
      return { n: ps.length, ppg: ps.length ? mean(ps.map((p) => p.ppg)) : null, hit: ps.length ? ps.filter((p) => p.hit).length / ps.length : null };
    }),
  );
}

export function roundValue() {
  const raw = rawSnapshot();
  const all: ValuePick[] = [];
  const others: { year: number; pos: string }[] = [];
  for (const s of raw.seasons) {
    const year = Number(s.league.season);
    const sv = seasonView(year);
    const draft = s.drafts.find((d: any) => d.picks.length > 0);
    if (!draft) continue;
    // Regular-season points on a league roster. A week counts as a game when he scored anything; a zero is a bye or a week he did not play.
    const pts = new Map<string, { total: number; games: number }>();
    for (const r of rosterWeeks()) {
      if (r.season !== year || r.week >= sv.playoffStart) continue;
      for (const [pid, p] of Object.entries(r.pp)) {
        const e = pts.get(pid) ?? { total: 0, games: 0 };
        e.total += p;
        if (p !== 0) e.games++;
        pts.set(pid, e);
      }
    }
    const season: ValuePick[] = [];
    for (const p of draft.picks) {
      const pid = String(p.player_id);
      const pos = playerInfo(pid).pos;
      if (!(VALUE_POS as readonly string[]).includes(pos)) {
        others.push({ year, pos });
        continue;
      }
      const e = pts.get(pid) ?? { total: 0, games: 0 };
      season.push({ year, round: p.round, pick: p.pick_no, pid, pos, keeper: !!p.is_keeper, games: e.games, total: e.total, ppg: e.games >= 2 ? e.total / e.games : 0, hit: false });
    }
    for (const pos of VALUE_POS) {
      const ranked = season.filter((p) => p.pos === pos).sort((a, b) => b.total - a.total);
      ranked.slice(0, HIT_LINE[pos]).forEach((p) => (p.hit = true));
    }
    all.push(...season);
  }

  const pooled = all.filter((p) => POOLED.includes(p.year));
  const table = cells(pooled);
  // Best value round: the highest average points per game among rounds with at least MIN_PICKS picks at the position.
  const best = VALUE_POS.map((pos, j) => {
    const rows = table.map((r, i) => ({ round: i + 1, ...r[j] })).filter((c) => c.n >= MIN_PICKS);
    return { pos, best: [...rows].sort((a, b) => b.ppg! - a.ppg!)[0] ?? null };
  });

  const years = [...new Set(all.map((p) => p.year))].sort((a, b) => a - b);
  const md = getModel();
  return {
    picks: all,
    others,
    table,
    best,
    keepers: all.filter((p) => p.keeper).length,
    perSeason: years.map((y) => ({ year: y, complete: md.seasons.find((x) => x.year === y)?.complete ?? false, table: cells(all.filter((p) => p.year === y)) })),
  };
}
