// Trade market index and trade deadline report. A player's price is his points per game on league rosters that
// season in the weeks before the trade. All computed at build time from data/snapshot.json.
import { getModel, season as seasonView, type SeasonView } from "./league";
import { playerInfo, rawSnapshot, rosterWeeks } from "./analytics";
import { weekSnapshots } from "./series";

/* eslint-disable @typescript-eslint/no-explicit-any */

/** Games a player needs before the trade week to have a price. */
export const MIN_GAMES = 2;
/** Net points per game bought (or sold) at the deadline that makes a team a buyer (or seller). */
export const BUY_LINE = 3;
/** Weeks in the deadline window, counting the deadline week. */
export const WINDOW_WEEKS = 4;
export const POSITIONS = ["QB", "RB", "WR", "TE", "K", "DEF"];

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const mean = (xs: number[]) => (xs.length ? sum(xs) / xs.length : 0);
const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const posOrder = (pos: string) => (POSITIONS.includes(pos) ? POSITIONS.indexOf(pos) : POSITIONS.length);

/* ---------- player games: weeks on a league roster with a non-zero score ---------- */
let gameCache: Map<string, { week: number; pts: number }[]> | null = null;
function playerGames(year: number, pid: string) {
  if (!gameCache) {
    gameCache = new Map();
    for (const rw of rosterWeeks())
      for (const [p, pts] of Object.entries(rw.pp)) {
        // Byes and weeks a player sat out score exactly 0, so they are not games.
        if (pts === 0) continue;
        const k = `${rw.season}|${p}`;
        const list = gameCache.get(k) ?? [];
        list.push({ week: rw.week, pts });
        gameCache.set(k, list);
      }
  }
  return gameCache.get(`${year}|${pid}`) ?? [];
}

export type PricedPlayer = {
  pid: string;
  name: string;
  pos: string;
  /** Points per game before the trade week, or null with fewer than MIN_GAMES games (unpriced). */
  price: number | null;
  games: number;
  /** Points per game from the trade week to the end of the regular season; 0 if he never scored again. */
  hindsight: number;
};

function pricePlayer(year: number, week: number, lastRegular: number, pid: string): PricedPlayer {
  const g = playerGames(year, pid);
  const before = g.filter((x) => x.week < week);
  const after = g.filter((x) => x.week >= week && x.week <= lastRegular);
  const p = playerInfo(pid);
  return {
    pid,
    name: p.name,
    pos: p.pos,
    price: before.length >= MIN_GAMES ? mean(before.map((x) => x.pts)) : null,
    games: before.length,
    hindsight: mean(after.map((x) => x.pts)),
  };
}

export type MarketSide = {
  season: number;
  week: number;
  when: number;
  ownerId: string;
  partners: string[];
  gets: PricedPlayer[];
  gives: PricedPlayer[];
  /** Sum of prices of priced players received. */
  got: number;
  /** Sum of prices of priced players given. */
  paid: number;
  /** The highest-priced player received. */
  headline: PricedPlayer | null;
  /** paid / got, or null unless both sides of the side have a priced player. */
  ratio: number | null;
  /** Sum of hindsight points per game of the priced players received. */
  hindsight: number;
  /** hindsight / got. */
  returnRatio: number | null;
};

export type PickMove = { season: string; round: number; from: string; to: string };
export type MarketTrade = { season: number; week: number; when: number; sides: MarketSide[]; picks: PickMove[] };

let tradeCache: MarketTrade[] | null = null;
/** Every completed trade with each player priced, oldest first. */
export function marketTrades(): MarketTrade[] {
  if (tradeCache) return tradeCache;
  const out: MarketTrade[] = [];
  for (const s of rawSnapshot().seasons) {
    const year = Number(s.league.season);
    const ownerOf: Record<number, string> = Object.fromEntries(s.rosters.map((x: any) => [x.roster_id, x.owner_id ?? `unowned-${x.roster_id}`]));
    const lastRegular = seasonView(year).playoffStart - 1;
    for (const [wk, list] of Object.entries<any[]>(s.transactions)) {
      for (const t of list) {
        if (t.type !== "trade" || t.status !== "complete") continue;
        const week = Number(wk);
        const rids = t.roster_ids as number[];
        const sides = rids.map((rid): MarketSide => {
          const price = (pid: string) => pricePlayer(year, week, lastRegular, pid);
          const gets = Object.entries<number>(t.adds ?? {}).filter(([, to]) => to === rid).map(([p]) => price(p));
          const gives = Object.entries<number>(t.drops ?? {}).filter(([, from]) => from === rid).map(([p]) => price(p));
          const pricedGets = gets.filter((p) => p.price != null).sort((a, b) => b.price! - a.price!);
          const got = sum(pricedGets.map((p) => p.price!));
          const paid = sum(gives.filter((p) => p.price != null).map((p) => p.price!));
          const hindsight = sum(pricedGets.map((p) => p.hindsight));
          return {
            season: year,
            week,
            when: t.created,
            ownerId: ownerOf[rid],
            partners: rids.filter((r) => r !== rid).map((r) => ownerOf[r]),
            gets,
            gives,
            got,
            paid,
            headline: pricedGets[0] ?? null,
            ratio: got > 0 && paid > 0 ? paid / got : null,
            hindsight,
            returnRatio: got > 0 ? hindsight / got : null,
          };
        });
        const picks = (t.draft_picks ?? []).map((d: any) => ({ season: String(d.season), round: d.round, from: ownerOf[d.previous_owner_id], to: ownerOf[d.owner_id] }));
        out.push({ season: year, week, when: t.created, sides, picks });
      }
    }
  }
  out.sort((a, b) => a.when - b.when);
  return (tradeCache = out);
}

/* ---------- trade market index ---------- */
export type IndexCell = { pos: string; index: number; n: number };

function indexOf(sides: MarketSide[], value: (s: MarketSide) => number): IndexCell[] {
  const by = new Map<string, number[]>();
  for (const s of sides) {
    const pos = s.headline!.pos;
    by.set(pos, [...(by.get(pos) ?? []), value(s)]);
  }
  return [...by.entries()].map(([pos, xs]) => ({ pos, index: median(xs), n: xs.length })).sort((a, b) => posOrder(a.pos) - posOrder(b.pos) || a.pos.localeCompare(b.pos));
}

export function tradeMarket() {
  const trades = marketTrades();
  const sides = trades.flatMap((t) => t.sides);
  const priced = sides.filter((s) => s.ratio != null);
  const seasons = getModel().seasons.map((s) => {
    const ts = trades.filter((t) => t.season === s.year);
    const ss = ts.flatMap((t) => t.sides);
    const ps = ss.filter((x) => x.ratio != null);
    const moved = ss.flatMap((x) => x.gets);
    return {
      year: s.year,
      trades: ts.length,
      sides: ss.length,
      priced: ps.length,
      players: moved.length,
      unpriced: moved.filter((p) => p.price == null).length,
      index: indexOf(ps, (x) => x.ratio!),
    };
  });
  const byRatio = [...priced].sort((a, b) => b.ratio! - a.ratio!);
  return {
    sides: sides.length,
    priced,
    players: sides.flatMap((s) => s.gets).length,
    unpriced: sides.flatMap((s) => s.gets).filter((p) => p.price == null).length,
    /** Unpriced players traded in week MIN_GAMES or earlier, before anyone could have MIN_GAMES games. */
    earlyUnpriced: sides.filter((s) => s.week <= MIN_GAMES).flatMap((s) => s.gets).filter((p) => p.price == null).length,
    index: indexOf(priced, (x) => x.ratio!),
    seasons,
    priciest: byRatio.slice(0, 8),
    cheapest: byRatio.slice(-8).reverse(),
    returns: indexOf(priced, (x) => x.returnRatio!),
    picks: trades.flatMap((t) => t.picks.map((p) => ({ ...p, tradeSeason: t.season, week: t.week }))),
  };
}

/* ---------- trade deadline report ---------- */
export type Role = "buyer" | "holder" | "seller";
export const ROLES: Role[] = ["buyer", "holder", "seller"];

export type DeadlineTeam = {
  ownerId: string;
  teamName: string;
  w: number;
  l: number;
  t: number;
  rank: number;
  contender: boolean;
  deals: MarketSide[];
  received: number;
  given: number;
  net: number;
  role: Role;
  madePlayoffs: boolean;
  /** Final place: playoff finish for playoff teams, then the rest by regular-season rank. Null until a season is complete. */
  place: number | null;
  ppgBefore: number;
  ppgAfter: number;
  ppgChange: number;
};

export function deadlineWeek(year: number): number {
  return Number(rawSnapshot().seasons.find((s: any) => Number(s.league.season) === year).league.settings.trade_deadline);
}

function finalPlaces(sv: SeasonView): Map<string, number> {
  if (!sv.complete) return new Map();
  const key = (t: SeasonView["teams"][number]) => (t.finish != null ? t.finish : 100 + t.rank);
  return new Map([...sv.teams].sort((a, b) => key(a) - key(b)).map((t, i) => [t.ownerId, i + 1]));
}

export function deadlineReport(year: number) {
  const sv = seasonView(year);
  const deadline = deadlineWeek(year);
  const from = deadline - WINDOW_WEEKS + 1;
  const lastRegular = sv.playoffStart - 1;
  const snap = weekSnapshots(year).find((s) => s.week === deadline - 1)!;
  const trades = marketTrades().filter((t) => t.season === year && t.week >= from && t.week <= deadline);
  const places = finalPlaces(sv);
  const weeks = rosterWeeks().filter((r) => r.season === year && r.week <= lastRegular);
  const rows: DeadlineTeam[] = snap.rows.map((r) => {
    const deals = trades.flatMap((t) => t.sides.filter((s) => s.ownerId === r.ownerId));
    const received = sum(deals.map((d) => d.got));
    const given = sum(deals.map((d) => d.paid));
    const net = received - given;
    const mine = weeks.filter((w) => w.ownerId === r.ownerId);
    const ppgBefore = mean(mine.filter((w) => w.week <= deadline).map((w) => w.points));
    const ppgAfter = mean(mine.filter((w) => w.week > deadline).map((w) => w.points));
    return {
      ownerId: r.ownerId,
      teamName: r.teamName,
      w: r.w,
      l: r.l,
      t: r.t,
      rank: r.rank,
      contender: r.rank <= sv.playoffTeams,
      deals,
      received,
      given,
      net,
      role: net >= BUY_LINE ? "buyer" : net <= -BUY_LINE ? "seller" : "holder",
      madePlayoffs: sv.teams.find((t) => t.ownerId === r.ownerId)!.madePlayoffs,
      place: places.get(r.ownerId) ?? null,
      ppgBefore,
      ppgAfter,
      ppgChange: ppgAfter - ppgBefore,
    };
  });
  const grid = [true, false].map((contender) => ({
    contender,
    cells: ROLES.map((role) => {
      const rs = rows.filter((r) => r.contender === contender && r.role === role);
      return { role, teams: rs.length, playoffs: rs.filter((r) => r.madePlayoffs).length };
    }),
  }));
  return { year, complete: sv.complete, deadline, from, standingsWeek: deadline - 1, lastRegular, playoffTeams: sv.playoffTeams, trades, rows, grid };
}

/** How buyers, holders and sellers finished, every season together. */
export function deadlineSummary() {
  const all = getModel().seasons.flatMap((s) => deadlineReport(s.year).rows);
  return ROLES.map((role) => {
    const rs = all.filter((r) => r.role === role);
    const placed = rs.filter((r) => r.place != null);
    return {
      role,
      teams: rs.length,
      contenders: rs.filter((r) => r.contender).length,
      playoffs: rs.filter((r) => r.madePlayoffs).length,
      placed: placed.length,
      avgPlace: placed.length ? mean(placed.map((r) => r.place!)) : null,
      titles: placed.filter((r) => r.place === 1).length,
      ppgChange: mean(rs.map((r) => r.ppgChange)),
    };
  });
}
