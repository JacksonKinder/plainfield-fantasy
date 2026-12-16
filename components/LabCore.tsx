// Pure helpers shared by the server (lib/labs.ts) and the client labs. No imports, no I/O.
// Kept as a .tsx module only so it sits with the Lab* components; it contains no JSX.

export const FLEX: Record<string, string[]> = {
  FLEX: ["RB", "WR", "TE"],
  SUPER_FLEX: ["QB", "RB", "WR", "TE"],
  REC_FLEX: ["WR", "TE"],
  WRRB_FLEX: ["RB", "WR"],
};
const OFF_SLOTS = ["BN", "IR", "TAXI"];

export const liveSlots = (rosterPositions: string[]) => rosterPositions.filter((s) => !OFF_SLOTS.includes(s));
export const slotLabel = (s: string) => (s === "FLEX" ? "Flex" : s === "SUPER_FLEX" ? "Super flex" : s);
export const fits = (slot: string, pos: string) => (FLEX[slot] ? FLEX[slot].includes(pos) : pos === slot);

export type Pl = { pid: string; pos: string; pts: number };

/** Best legal lineup: fixed slots take the best at their position, then flex slots take the best left over. */
export function bestFill(slots: string[], pool: Pl[]): (Pl | null)[] {
  const sorted = [...pool].sort((a, b) => b.pts - a.pts);
  const used = new Set<string>();
  const out: (Pl | null)[] = slots.map(() => null);
  const pass = (flex: boolean) =>
    slots.forEach((s, i) => {
      if (!!FLEX[s] !== flex) return;
      const c = sorted.find((x) => !used.has(x.pid) && fits(s, x.pos));
      if (c) {
        used.add(c.pid);
        out[i] = c;
      }
    });
  pass(false);
  pass(true);
  return out;
}

/** True when these positions can all be placed into distinct legal slots. */
export function canFill(slots: string[], positions: string[]): boolean {
  if (positions.length > slots.length) return false;
  const left = [...positions];
  const take = (ok: (p: string) => boolean) => {
    const i = left.findIndex(ok);
    if (i >= 0) left.splice(i, 1);
  };
  for (const s of slots.filter((x) => !FLEX[x])) take((p) => p === s);
  for (const s of slots.filter((x) => FLEX[x])) take((p) => FLEX[s].includes(p));
  return left.length === 0;
}

export const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const h = s.length / 2;
  return s.length ? (s.length % 2 ? s[Math.floor(h)] : (s[h - 1] + s[h]) / 2) : 0;
};

/* ---------- slim per-season payload for the replay and lineup lab ---------- */
export type LabTeamWeek = {
  s: string[]; // player id per starting slot ("" = empty), same order as LabYear.slots
  p: [string, number][]; // every rostered player: id and points
  t: number; // team total for the week
  o: number; // opponent team index, -1 if none that week
};
export type LabYear = {
  year: number;
  hasMedian: boolean;
  playoffStart: number;
  slots: string[];
  teams: { id: string; name: string; team: string }[]; // index = position in finishing order
  pl: Record<string, [string, string]>; // player id -> [name, position]
  weeks: Record<string, (LabTeamWeek | null)[]>; // week -> one entry per team index
  initial: { team: number; week: number };
};

/* ---------- parallel league ---------- */
export type SeasonSim = {
  year: number;
  hasMedian: boolean;
  playoffStart: number;
  teams: string[]; // owner ids in real finishing order
  pts: number[][]; // pts[week - 1][team]
  games: [number, number, number][]; // real regular-season games: [week, team a, team b]
  real: [number, number, number][]; // real [wins, losses, ties] per team
  realChamp: number;
  realField: number[];
};
export type Settings = { median: "real" | "on" | "off"; size: 4 | 6 | 8; seed: "record" | "points" };
export const DEFAULTS: Settings = { median: "real", size: 6, seed: "record" };

export type SimGame = { label: string; round: number; week: number; a: number; b: number; pa: number; pb: number; winner: number };
export type SimResult = {
  order: number[]; // team indexes, seed 1 first (all teams)
  rec: { w: number; l: number; t: number; pf: number }[];
  field: number[]; // team indexes in the playoffs, seed order
  games: SimGame[];
  champion: number;
  runnerUp: number;
};

export function simulate(s: SeasonSim, st: Settings): SimResult {
  const n = s.teams.length;
  const rec = s.teams.map(() => ({ w: 0, l: 0, t: 0, pf: 0 }));
  for (let wk = 1; wk < s.playoffStart; wk++) for (let i = 0; i < n; i++) rec[i].pf += s.pts[wk - 1][i];
  for (const [wk, a, b] of s.games) {
    const pa = s.pts[wk - 1][a], pb = s.pts[wk - 1][b];
    if (pa > pb) {
      rec[a].w++;
      rec[b].l++;
    } else if (pa < pb) {
      rec[b].w++;
      rec[a].l++;
    } else {
      rec[a].t++;
      rec[b].t++;
    }
  }
  if (st.median === "on" || (st.median === "real" && s.hasMedian)) {
    for (let wk = 1; wk < s.playoffStart; wk++) {
      const m = median(s.pts[wk - 1]);
      for (let i = 0; i < n; i++) {
        const p = s.pts[wk - 1][i];
        if (p > m) rec[i].w++;
        else if (p < m) rec[i].l++;
        else rec[i].t++;
      }
    }
  }
  const score = (i: number) => rec[i].w + rec[i].t / 2;
  const order = s.teams.map((_, i) => i).sort((a, b) => (st.seed === "points" ? rec[b].pf - rec[a].pf : (score(b) - score(a)) || rec[b].pf - rec[a].pf) || a - b);
  const seedOf = (i: number) => order.indexOf(i);
  const field = order.slice(0, st.size);
  const seed = (k: number) => field[k - 1];
  const games: SimGame[] = [];
  const play = (a: number, b: number, round: number, week: number, label: string) => {
    const pa = s.pts[week - 1][a], pb = s.pts[week - 1][b];
    const winner = pa > pb ? a : pb > pa ? b : seedOf(a) < seedOf(b) ? a : b;
    games.push({ label, round, week, a, b, pa, pb, winner });
    return winner;
  };
  const ps = s.playoffStart;
  let f1: number, f2: number;
  if (st.size === 4) {
    f1 = play(seed(1), seed(4), 1, ps + 1, "Semifinals");
    f2 = play(seed(2), seed(3), 1, ps + 1, "Semifinals");
  } else if (st.size === 6) {
    const w45 = play(seed(4), seed(5), 1, ps, "Wild card");
    const w36 = play(seed(3), seed(6), 1, ps, "Wild card");
    f1 = play(seed(1), w45, 2, ps + 1, "Semifinals");
    f2 = play(seed(2), w36, 2, ps + 1, "Semifinals");
  } else {
    const w18 = play(seed(1), seed(8), 1, ps, "Quarterfinals");
    const w45 = play(seed(4), seed(5), 1, ps, "Quarterfinals");
    const w27 = play(seed(2), seed(7), 1, ps, "Quarterfinals");
    const w36 = play(seed(3), seed(6), 1, ps, "Quarterfinals");
    f1 = play(w18, w45, 2, ps + 1, "Semifinals");
    f2 = play(w27, w36, 2, ps + 1, "Semifinals");
  }
  const champion = play(f1, f2, 3, ps + 2, "Championship");
  return { order, rec, field, games, champion, runnerUp: champion === f1 ? f2 : f1 };
}
