// Manager bots for the mock draft. Pure functions with no Node imports, so the client component can use them.

export type BoardRow = { name: string; pos: string; team: string; adp: number };

/** One real manager's draft habits, built from draftDna() on the server. */
export type Bot = {
  id: string;
  name: string;
  color: string;
  drafts: number;
  share: number[][]; // [band][position] as 0 to 1, same layout as DraftDna.share
  reach: number | null; // average picks earlier than ADP; positive = reaches
  firstQb: number | null; // average round of first QB
  firstTe: number | null;
  depth: number; // how fast pick weights fall off down the board: higher = digs deeper (reaches more than the league)
};

// Mirrors BANDS and DNA_POS in lib/identity.ts (that file reads the snapshot from disk, so it cannot ship to the browser).
const BAND_LABELS = ["rounds 1 to 3", "rounds 4 to 8", "round 9 and later"];
const POS = ["QB", "RB", "WR", "TE", "K/DEF"];
export const MIN_DRAFTS = 2;
// The generic bots' 0.55/0.25/0.13/0.07 decay, carried to 8 slots by halving.
export const DECAY = [0.55, 0.25, 0.13, 0.07, 0.035, 0.0175, 0.00875, 0.004375];

const isK = (pos: string) => pos === "K" || pos === "PK";
const bandOf = (round: number) => (round <= 3 ? 0 : round <= 8 ? 1 : 2);
const posIndex = (pos: string) => (isK(pos) || pos === "DEF" ? 4 : POS.indexOf(pos));

/** Seeded random numbers (same as lib/insights.ts). */
export function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle<T>(xs: T[], seed: number): T[] {
  const r = rng(seed);
  const out = [...xs];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export const usesDna = (bot: Bot) => bot.drafts >= MIN_DRAFTS;
export const qbFrom = (bot: Bot) => (bot.firstQb == null ? 1 : Math.max(1, Math.round(bot.firstQb) - 1));
export const teFrom = (bot: Bot) => (bot.firstTe == null ? 1 : Math.max(1, Math.round(bot.firstTe) - 1));

/** The short "why" shown next to a manager bot's pick. */
export function reason(bot: Bot, round: number, pos: string, firstAtPos: boolean) {
  const i = posIndex(pos);
  if (i < 0) return "";
  const b = bandOf(round);
  const label = i === 4 ? "K or DEF" : POS[i];
  let out = `takes a ${label} in ${BAND_LABELS[b]} ${Math.round(bot.share[b][i] * 100)}% of the time`;
  if (firstAtPos && pos === "QB" && bot.firstQb != null) out += `, first QB on average in round ${bot.firstQb.toFixed(1)}`;
  if (firstAtPos && pos === "TE" && bot.firstTe != null) out += `, first TE on average in round ${bot.firstTe.toFixed(1)}`;
  return out;
}

/**
 * One pick for a manager bot. `own` is the bot's picks so far, `rand` a seeded number in [0, 1).
 * Pool: the 8 best eligible players left by ADP.
 * Weight: depth^slot (a manager who reaches more than the league looks further down the board) times
 * (the manager's share for that position in this round band + 0.05).
 */
export function managerPick(board: BoardRow[], taken: Set<string>, own: BoardRow[], round: number, bot: Bot, rand: number, noDef: boolean) {
  const count = (test: (pos: string) => boolean) => own.filter((p) => test(p.pos)).length;
  const qbs = count((p) => p === "QB");
  const tes = count((p) => p === "TE");
  const left = board.filter((p) => !taken.has(p.name) && !(noDef && p.pos === "DEF"));
  const ok = (p: BoardRow) => {
    if (isK(p.pos)) return round >= 12 && count(isK) === 0;
    if (p.pos === "DEF") return round >= 12 && count((x) => x === "DEF") === 0;
    if (p.pos === "QB") return round >= qbFrom(bot) && qbs < 2 && (qbs === 0 || round >= 6);
    if (p.pos === "TE") return round >= teFrom(bot) && tes < 2;
    return true;
  };
  const pool = left
    .filter(ok)
    .sort((x, y) => x.adp - y.adp)
    .slice(0, DECAY.length);
  if (!pool.length) {
    const p = left[0] ?? board.find((x) => !taken.has(x.name))!;
    return { player: p, why: "nothing left fits its rules, so it takes the best player left by ADP" };
  }
  const b = bandOf(round);
  const weights = pool.map((p, j) => bot.depth ** j * ((bot.share[b]?.[posIndex(p.pos)] ?? 0) + 0.05));
  let x = rand * weights.reduce((s, w) => s + w, 0);
  let pick = pool[0];
  for (let j = 0; j < pool.length; j++) {
    x -= weights[j];
    if (x <= 0) {
      pick = pool[j];
      break;
    }
  }
  const first = (pick.pos === "QB" && qbs === 0) || (pick.pos === "TE" && tes === 0);
  return { player: pick, why: reason(bot, round, pick.pos, first) };
}
