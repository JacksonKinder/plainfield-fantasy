// Story-shaped views of league history: season arcs, rivalry heat, eras, droughts, hall of fame, forecast.
import { getModel, isLeagueGame, teamIn, type Game, type SeasonView } from "./league";
import { eloHistory, previews, teamParams, weekSnapshots } from "./series";
import { nameOf, seasonPct } from "./stats";
import { pairHistory, pairs } from "./lists";
import { pct, rec } from "./format";

const r1 = (n: number) => Math.round(n * 10) / 10;
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
export const ord = (n: number) => {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] ?? s[v] ?? s[0]}`;
};

/** Knockout rounds of the winners bracket. Placement games (third, fifth) do not count as playoff wins. */
const KNOCKOUT = ["Wild card", "Semifinals", "Championship"];

function seasonOf(year: number): SeasonView {
  return getModel().seasons.find((s) => s.year === year)!;
}
function played(g: Game) {
  const m = getModel();
  const s = seasonOf(g.season);
  return s.complete || g.week < (m.nflWeek || s.latestWeek);
}
function regularDone(s: SeasonView) {
  return s.complete || (getModel().nflWeek || s.latestWeek) >= s.playoffStart;
}
const winnerOf = (g: Game) => (g.a.points > g.b.points ? g.a.ownerId : g.b.points > g.a.points ? g.b.ownerId : null);
const has = (g: Game, id: string) => g.a.ownerId === id || g.b.ownerId === id;
const knockout = (year: number) => getModel().games.filter((g) => g.season === year && g.kind === "playoff" && KNOCKOUT.includes(g.label ?? ""));
function playoffWins(year: number, id: string) {
  return knockout(year).filter((g) => played(g) && winnerOf(g) === id).length;
}
function deepestRound(year: number, id: string) {
  const ls = knockout(year).filter((g) => has(g, id)).map((g) => KNOCKOUT.indexOf(g.label!));
  return ls.length ? KNOCKOUT[Math.max(...ls)] : null;
}

/* ---------- season arcs ---------- */
export type ArcKind = "comeback" | "collapse" | "cinderella" | "wire" | "pacesetter";
export type Arc = { kind: ArcKind; year: number; ownerId: string; headline: string; facts: string[]; ranks: number[]; weeks: number[] };
export type SeasonArcs = { year: number; complete: boolean; teams: number; playoffTeams: number; arcs: Arc[] };

export function arcs(): SeasonArcs[] {
  return getModel().seasons.map((s) => {
    const snaps = weekSnapshots(s.year).filter((x) => x.week < s.playoffStart);
    const base = { year: s.year, complete: s.complete, teams: s.teams.length, playoffTeams: s.playoffTeams };
    if (snaps.length < 4 || !regularDone(s)) return { ...base, arcs: [] };
    const weeks = snaps.map((x) => x.week);
    const ranks = (id: string) => snaps.map((x) => x.rows.find((r) => r.ownerId === id)!.rank);
    const early = snaps[3];
    const at = (id: string) => early.rows.find((r) => r.ownerId === id)!;
    const n = s.teams.length;
    const out: Arc[] = [];
    const ending = (id: string) => {
      const t = teamIn(s.year, id)!;
      if (s.complete && t.finish === 1) return "Won the title.";
      if (s.complete && t.finish === 2) return "Lost in the championship game.";
      const d = deepestRound(s.year, id);
      if (!d) return t.madePlayoffs ? "Made the playoffs." : "Missed the playoffs.";
      return s.complete ? `Went out in the ${d.toLowerCase()} round.` : `Reached the ${d.toLowerCase()} round so far.`;
    };

    const comeback = s.teams
      .filter((t) => t.madePlayoffs)
      .map((t) => ({ t, e: at(t.ownerId) }))
      .sort((a, b) => b.e.rank - a.e.rank)[0];
    if (comeback && comeback.e.rank > s.playoffTeams) {
      const { t, e } = comeback;
      out.push({
        kind: "comeback",
        year: s.year,
        ownerId: t.ownerId,
        headline: `${nameOf(t.ownerId)} climbs from ${ord(e.rank)} to the playoffs`,
        facts: [`${rec(e.w, e.l, e.t)} and ${ord(e.rank)} of ${n} after week ${early.week}`, `Finished ${rec(t.wins, t.losses, t.ties)}, the ${ord(t.rank)} seed`, ending(t.ownerId)],
        ranks: ranks(t.ownerId),
        weeks,
      });
    }

    const collapse = s.teams
      .filter((t) => !t.madePlayoffs)
      .map((t) => ({ t, e: at(t.ownerId) }))
      .sort((a, b) => a.e.rank - b.e.rank)[0];
    if (collapse && collapse.e.rank <= Math.ceil(s.playoffTeams / 2)) {
      const { t, e } = collapse;
      out.push({
        kind: "collapse",
        year: s.year,
        ownerId: t.ownerId,
        headline: `${nameOf(t.ownerId)} goes from ${ord(e.rank)} to the couch`,
        facts: [`${rec(e.w, e.l, e.t)} and ${ord(e.rank)} of ${n} after week ${early.week}`, `Finished ${rec(t.wins, t.losses, t.ties)}, ${ord(t.rank)} place`, "Missed the playoffs."],
        ranks: ranks(t.ownerId),
        weeks,
      });
    }

    const cinderella = s.teams
      .filter((t) => t.madePlayoffs && t.rank > s.playoffTeams / 2 && playoffWins(s.year, t.ownerId) > 0)
      .sort((a, b) => playoffWins(s.year, b.ownerId) - playoffWins(s.year, a.ownerId) || b.rank - a.rank)[0];
    if (cinderella) {
      const t = cinderella;
      const w = playoffWins(s.year, t.ownerId);
      const champ = s.complete && t.finish === 1;
      out.push({
        kind: "cinderella",
        year: s.year,
        ownerId: t.ownerId,
        headline: champ
          ? `${nameOf(t.ownerId)}, the ${ord(t.rank)} seed, wins it all`
          : `${nameOf(t.ownerId)} turns the ${ord(t.rank)} seed into a playoff run`,
        facts: [`Entered as the ${ord(t.rank)} seed of ${s.playoffTeams}`, `${w} playoff win${w === 1 ? "" : "s"}`, ending(t.ownerId)],
        ranks: ranks(t.ownerId),
        weeks,
      });
    }

    const leaders = snaps.map((x) => x.rows[0].ownerId);
    const counts = new Map<string, number>();
    for (const id of leaders) counts.set(id, (counts.get(id) ?? 0) + 1);
    const [topId, topWeeks] = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
    const t = teamIn(s.year, topId)!;
    if (topWeeks === snaps.length) {
      out.push({
        kind: "wire",
        year: s.year,
        ownerId: topId,
        headline: `${nameOf(topId)} leads from week ${weeks[0]} to week ${weeks[weeks.length - 1]}`,
        facts: [`1st in all ${snaps.length} weekly standings`, `Finished ${rec(t.wins, t.losses, t.ties)}`, ending(topId)],
        ranks: ranks(topId),
        weeks,
      });
    } else if (topWeeks * 2 >= snaps.length) {
      out.push({
        kind: "pacesetter",
        year: s.year,
        ownerId: topId,
        headline: `${nameOf(topId)} sits on top for ${topWeeks} of ${snaps.length} weeks`,
        facts: [`1st in ${topWeeks} weekly standings`, `Finished ${rec(t.wins, t.losses, t.ties)}, the ${ord(t.rank)} seed`, ending(topId)],
        ranks: ranks(topId),
        weeks,
      });
    }
    return { ...base, arcs: out };
  });
}

/** Back-to-back (or longer) runs of reaching the semifinals. */
export type Dynasty = { ownerId: string; years: number[]; titles: number[]; finals: number[]; ranks: number[]; allYears: number[] };
export function dynasties(): Dynasty[] {
  const m = getModel();
  const out: Dynasty[] = [];
  for (const id of Object.keys(m.managers)) {
    const yrs = m.seasons.filter((s) => teamIn(s.year, id)).map((s) => s.year);
    let run: number[] = [];
    const flush = () => {
      if (run.length >= 2) {
        const titles = run.filter((y) => seasonOf(y).complete && teamIn(y, id)!.finish === 1);
        const finals = run.filter((y) => deepestRound(y, id) === "Championship");
        out.push({ ownerId: id, years: run, titles, finals, ranks: yrs.map((y) => teamIn(y, id)!.rank), allYears: yrs });
      }
      run = [];
    };
    for (const y of yrs) {
      const deep = knockout(y).some((g) => (g.label === "Semifinals" || g.label === "Championship") && has(g, id));
      if (deep) {
        if (run.length && y !== run[run.length - 1] + 1) flush(); // a skipped season breaks the run
        run.push(y);
      } else flush();
    }
    flush();
  }
  return out.sort((a, b) => b.years.length - a.years.length || b.titles.length - a.titles.length || b.finals.length - a.finals.length);
}

/* ---------- rivalry heat ---------- */
export type Heat = {
  a: string;
  b: string;
  games: number;
  aWins: number;
  bWins: number;
  ties: number;
  avgMargin: number;
  playoff: number;
  trades: number;
  parts: { games: number; close: number; playoff: number; trades: number; even: number };
  score: number;
};
export const HEAT_WEIGHTS = { games: 30, close: 20, playoff: 20, trades: 15, even: 15 };

export function rivalryHeat(): Heat[] {
  const m = getModel();
  const raw = pairs().map(([a, b]) => {
    const h = pairHistory(a, b);
    const trades = m.moves.filter((x) => x.kind === "trade" && x.teams.some((t) => t.ownerId === a) && x.teams.some((t) => t.ownerId === b)).length;
    const playoff = h.meetings.filter((x) => KNOCKOUT.includes(x.label ?? "")).length;
    return { a, b, games: h.meetings.length, aWins: h.aWins, bWins: h.bWins, ties: h.ties, avgMargin: h.avgMargin, playoff, trades };
  });
  const maxGames = Math.max(1, ...raw.map((x) => x.games));
  return raw
    .map((x) => {
      const W = HEAT_WEIGHTS;
      const parts = {
        games: W.games * (x.games / maxGames),
        close: W.close * (1 - Math.min(x.avgMargin, 40) / 40),
        playoff: W.playoff * (Math.min(x.playoff, 2) / 2),
        trades: W.trades * (Math.min(x.trades, 3) / 3),
        even: x.games ? W.even * (1 - Math.abs(x.aWins - x.bWins) / x.games) : 0,
      };
      const score = Math.round(parts.games + parts.close + parts.playoff + parts.trades + parts.even);
      return { ...x, parts, score };
    })
    .sort((p, q) => q.score - p.score || q.games - p.games);
}

/* ---------- eras ---------- */
export type EraSeason = { year: number; complete: boolean; champion: string | null; pfLeader: string; eloLeader: string | null; topSeed: string; top: string; topScore: number };
export type Era = {
  from: number;
  to: number;
  top: string;
  name: string;
  ongoing: boolean;
  seasons: EraSeason[];
  titles: number;
  pfLeads: number;
  eloLeads: number;
  topSeeds: number;
  wins: number;
  losses: number;
  ties: number;
  ppg: number;
  champions: { year: number; id: string }[];
};
export const ERA_POINTS = { champion: 3, pfLeader: 2, eloLeader: 2, topSeed: 1 };

export function eras(): Era[] {
  const m = getModel();
  const { series } = eloHistory();
  const years: EraSeason[] = m.seasons.map((s) => {
    const pfLeader = [...s.teams].sort((a, b) => b.pf - a.pf)[0].ownerId;
    let eloLeader: string | null = null;
    let best = -Infinity;
    for (const [id, pts] of Object.entries(series)) {
      const last = pts.filter((p) => p.season === s.year).pop();
      if (last && last.rating > best) [best, eloLeader] = [last.rating, id];
    }
    const champion = s.complete ? s.champion : null;
    const topSeed = s.teams[0].ownerId;
    const score = (id: string) =>
      (champion === id ? ERA_POINTS.champion : 0) + (pfLeader === id ? ERA_POINTS.pfLeader : 0) + (eloLeader === id ? ERA_POINTS.eloLeader : 0) + (topSeed === id ? ERA_POINTS.topSeed : 0);
    const top = [...s.teams].sort((a, b) => score(b.ownerId) - score(a.ownerId) || b.pf - a.pf)[0].ownerId;
    return { year: s.year, complete: s.complete, champion, pfLeader, eloLeader, topSeed, top, topScore: score(top) };
  });
  const groups: EraSeason[][] = [];
  for (const y of years) {
    const g = groups[groups.length - 1];
    if (g && g[g.length - 1].top === y.top) g.push(y);
    else groups.push([y]);
  }
  return groups.map((g) => {
    const top = g[0].top;
    const teams = g.map((y) => teamIn(y.year, top)!);
    const titles = g.filter((y) => y.champion === top).length;
    const pfLeads = g.filter((y) => y.pfLeader === top).length;
    const eloLeads = g.filter((y) => y.eloLeader === top).length;
    const topSeeds = g.filter((y) => y.topSeed === top).length;
    const wins = teams.reduce((a, t) => a + t.wins, 0);
    const losses = teams.reduce((a, t) => a + t.losses, 0);
    const ties = teams.reduce((a, t) => a + t.ties, 0);
    const games = wins + losses + ties;
    const n = g.length;
    const who = nameOf(top);
    const name =
      titles > 0
        ? `The ${who} ${n === 1 ? "year" : "years"}`
        : pfLeads > 0
          ? `The ${who} points ${n === 1 ? "party" : "parade"}`
          : eloLeads > 0
            ? `The ${who} Elo reign`
            : `The ${who} top seed ${n === 1 ? "year" : "years"}`;
    // Points per game uses team-season points for, divided by record games (median games count as games when the league uses them).
    const ppg = games ? teams.reduce((a, t) => a + t.pf, 0) / teams.reduce((a, t) => a + (t.wins + t.losses + t.ties) / (seasonOf(t.season).hasMedian ? 2 : 1), 0) : 0;
    return {
      from: g[0].year,
      to: g[n - 1].year,
      top,
      name,
      ongoing: g.some((y) => !y.complete),
      seasons: g,
      titles,
      pfLeads,
      eloLeads,
      topSeeds,
      wins,
      losses,
      ties,
      ppg: r1(ppg),
      champions: g.filter((y) => y.champion).map((y) => ({ year: y.year, id: y.champion! })),
    };
  });
}

/* ---------- droughts ---------- */
export type DroughtRow = {
  ownerId: string;
  active: boolean;
  seasons: number;
  lastTitle: number | null;
  titleDrought: number;
  lastPlayoffs: number | null;
  playoffDrought: number;
  lastWin: number | null;
  winDrought: number;
};
export type DroughtRun = { ownerId: string; metric: "title" | "playoffs"; length: number; from: number; to: number; endedIn: number | null };

function metricYears(id: string) {
  const m = getModel();
  const yrs = m.seasons.filter((s) => teamIn(s.year, id));
  const title = { events: yrs.filter((s) => s.complete && teamIn(s.year, id)!.finish === 1).map((s) => s.year), decided: yrs.filter((s) => s.complete).map((s) => s.year) };
  const playoffs = { events: yrs.filter((s) => regularDone(s) && teamIn(s.year, id)!.madePlayoffs).map((s) => s.year), decided: yrs.filter(regularDone).map((s) => s.year) };
  const winEvents = yrs.filter((s) => playoffWins(s.year, id) > 0).map((s) => s.year);
  const win = { events: winEvents, decided: yrs.filter((s) => s.complete || winEvents.includes(s.year)).map((s) => s.year) };
  return { seasons: yrs.length, title, playoffs, win };
}
const since = (x: { events: number[]; decided: number[] }) => {
  const last = x.events.length ? Math.max(...x.events) : null;
  return { last, drought: x.decided.filter((y) => last === null || y > last).length };
};

export function droughts() {
  const m = getModel();
  const rows: DroughtRow[] = [];
  const runs: DroughtRun[] = [];
  for (const id of Object.keys(m.managers)) {
    const y = metricYears(id);
    const t = since(y.title), p = since(y.playoffs), w = since(y.win);
    rows.push({
      ownerId: id,
      active: m.managers[id].active,
      seasons: y.seasons,
      lastTitle: t.last,
      titleDrought: t.drought,
      lastPlayoffs: p.last,
      playoffDrought: p.drought,
      lastWin: w.last,
      winDrought: w.drought,
    });
    for (const metric of ["title", "playoffs"] as const) {
      const x = y[metric];
      let run: number[] = [];
      for (const yr of x.decided) {
        if (x.events.includes(yr)) {
          if (run.length) runs.push({ ownerId: id, metric, length: run.length, from: run[0], to: run[run.length - 1], endedIn: yr });
          run = [];
        } else run.push(yr);
      }
      if (run.length) runs.push({ ownerId: id, metric, length: run.length, from: run[0], to: run[run.length - 1], endedIn: null });
    }
  }
  rows.sort((a, b) => Number(b.active) - Number(a.active) || b.titleDrought - a.titleDrought || b.playoffDrought - a.playoffDrought);
  runs.sort((a, b) => b.length - a.length || (a.endedIn === null ? -1 : 1) - (b.endedIn === null ? -1 : 1));
  return { rows, runs };
}

export function soClose() {
  const m = getModel();
  const finals: { year: number; loser: string; winner: string; lPts: number; wPts: number }[] = [];
  const semis: { year: number; loser: string; winner: string; lPts: number; wPts: number }[] = [];
  const topSeeds: { year: number; id: string; w: number; l: number; t: number; pf: number; finish: number | null }[] = [];
  for (const s of m.seasons) {
    for (const g of knockout(s.year).filter(played)) {
      const w = winnerOf(g);
      if (!w) continue;
      const [W, L] = g.a.ownerId === w ? [g.a, g.b] : [g.b, g.a];
      const row = { year: s.year, loser: L.ownerId, winner: W.ownerId, lPts: L.points, wPts: W.points };
      if (g.label === "Championship" && s.complete) finals.push(row);
      if (g.label === "Semifinals" && W.points - L.points < 10) semis.push(row);
    }
    if (s.complete && s.teams[0].finish !== 1) {
      const t = s.teams[0];
      topSeeds.push({ year: s.year, id: t.ownerId, w: t.wins, l: t.losses, t: t.ties, pf: t.pf, finish: t.finish });
    }
  }
  return { finals, semis: semis.sort((a, b) => a.wPts - a.lPts - (b.wPts - b.lPts)), topSeeds };
}

/* ---------- hall of fame ---------- */
export const HOF = { title: 10, runnerUp: 5, topSeed: 3, playoffs: 2, winning: 1, threshold: 20, minSeasons: 3 };
export type HofRow = {
  ownerId: string;
  active: boolean;
  points: number;
  seasons: number;
  titleYears: number[];
  runnerUpYears: number[];
  topSeedYears: number[];
  playoffs: number;
  winning: number;
  wins: number;
  losses: number;
  ties: number;
  pf: number;
  bestRecord: { wins: number; losses: number; ties: number } | null; // best season by win rate
  inducted: number | null;
  speech: string;
};

export function hallOfFame() {
  const m = getModel();
  const done = m.seasons.filter((s) => s.complete).sort((a, b) => a.year - b.year);
  const rows = new Map<string, HofRow>();
  for (const s of done) {
    for (const t of s.teams) {
      const r =
        rows.get(t.ownerId) ??
        ({ ownerId: t.ownerId, active: m.managers[t.ownerId].active, points: 0, seasons: 0, titleYears: [], runnerUpYears: [], topSeedYears: [], playoffs: 0, winning: 0, wins: 0, losses: 0, ties: 0, pf: 0, bestRecord: null, inducted: null, speech: "" } as HofRow);
      r.seasons++;
      r.wins += t.wins;
      r.losses += t.losses;
      r.ties += t.ties;
      r.pf += t.pf;
      if (!r.bestRecord || seasonPct(t) > seasonPct(r.bestRecord)) r.bestRecord = { wins: t.wins, losses: t.losses, ties: t.ties };
      if (t.finish === 1) r.titleYears.push(s.year);
      if (t.finish === 2) r.runnerUpYears.push(s.year);
      if (t.rank === 1) r.topSeedYears.push(s.year);
      if (t.madePlayoffs) r.playoffs++;
      if (t.wins > t.losses) r.winning++;
      r.points =
        HOF.title * r.titleYears.length + HOF.runnerUp * r.runnerUpYears.length + HOF.topSeed * r.topSeedYears.length + HOF.playoffs * r.playoffs + HOF.winning * r.winning;
      rows.set(t.ownerId, r);
    }
    for (const r of rows.values()) if (r.inducted === null && r.seasons >= HOF.minSeasons && r.points >= HOF.threshold) r.inducted = s.year;
  }
  const out = [...rows.values()];
  for (const r of out) r.speech = speech(r);
  const classes = [...new Set(out.filter((r) => r.inducted).map((r) => r.inducted!))]
    .sort((a, b) => a - b)
    .map((year) => ({ year, members: out.filter((r) => r.inducted === year).sort((a, b) => b.points - a.points) }));
  const waiting = out.filter((r) => !r.inducted).sort((a, b) => Number(b.active) - Number(a.active) || b.points - a.points);
  return { classes, waiting, lastYear: done.length ? done[done.length - 1].year : null };
}

function speech(r: HofRow) {
  const who = nameOf(r.ownerId);
  const g = r.wins + r.losses + r.ties;
  const list = (ys: number[]) => (ys.length === 1 ? `${ys[0]}` : `${ys.slice(0, -1).join(", ")} and ${ys[ys.length - 1]}`);
  const parts = [
    `Over ${r.seasons} finished seasons, ${who} went ${rec(r.wins, r.losses, r.ties)}, a ${pct(g ? (r.wins + r.ties / 2) / g : 0)} win rate, and piled up ${r.pf.toFixed(1)} points.`,
  ];
  if (r.titleYears.length) parts.push(`Champion in ${list(r.titleYears)}. That banner never comes down.`);
  if (r.runnerUpYears.length) parts.push(`Played in the title game and came up one win short in ${list(r.runnerUpYears)}.`);
  if (r.topSeedYears.length) parts.push(`Finished the regular season as the top seed in ${list(r.topSeedYears)}.`);
  parts.push(`${r.playoffs} playoff trip${r.playoffs === 1 ? "" : "s"} in ${r.seasons} tries, and a best regular season of ${r.bestRecord ? rec(r.bestRecord.wins, r.bestRecord.losses, r.bestRecord.ties) : "none"}.`);
  return parts.join(" ");
}

/* ---------- forecast ---------- */
function phi(z: number) {
  // Abramowitz and Stegun approximation of the normal CDF.
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989423 * Math.exp((-z * z) / 2);
  const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return z > 0 ? 1 - p : p;
}

export type Form = { ownerId: string; last3: number; seasonAvg: number; diff: number; streak: number };
export type Cast = {
  a: string;
  b: string;
  label: string;
  aMean: number;
  bMean: number;
  winA: number;
  fav: string;
  dog: string;
  favProb: number;
  sky: string;
  trap: boolean;
  upset: boolean;
  result: { aPts: number; bPts: number } | null;
};

function forms(year: number): Map<string, Form> {
  const games = getModel().games.filter((g) => g.season === year && played(g)).sort((a, b) => a.week - b.week);
  const out = new Map<string, Form>();
  for (const t of seasonOf(year).teams) {
    const mine = games.filter((g) => has(g, t.ownerId));
    const pts = mine.map((g) => (g.a.ownerId === t.ownerId ? g.a.points : g.b.points));
    let streak = 0;
    for (const g of [...mine].filter((x) => isLeagueGame(x)).reverse()) {
      const w = winnerOf(g);
      if (!w) break;
      const won = w === t.ownerId;
      if (streak === 0) streak = won ? 1 : -1;
      else if (won === streak > 0) streak += won ? 1 : -1;
      else break;
    }
    const last3 = mean(pts.slice(-3));
    const seasonAvg = mean(pts);
    out.set(t.ownerId, { ownerId: t.ownerId, last3: r1(last3), seasonAvg: r1(seasonAvg), diff: r1(last3 - seasonAvg), streak });
  }
  return out;
}

export function forecast() {
  const m = getModel();
  const cur = m.current;
  const pv = previews();
  let mode: "upcoming" | "final" = "upcoming";
  let week = pv.week;
  let rows: { a: string; b: string; label: string; aMean: number; bMean: number; winA: number; result: { aPts: number; bPts: number } | null }[] = pv.games.map((g) => ({
    a: g.a,
    b: g.b,
    label: g.label,
    aMean: g.aMean,
    bMean: g.bMean,
    winA: g.winA,
    result: null,
  }));
  if (cur.complete || !rows.length) {
    mode = "final";
    const done = m.games.filter((g) => g.season === cur.year && g.kind !== "consolation" && played(g));
    week = Math.max(...done.map((g) => g.week));
    const params = teamParams(cur.year);
    rows = done
      .filter((g) => g.week === week)
      .map((g) => {
        const A = params.get(g.a.ownerId)!, B = params.get(g.b.ownerId)!;
        return { a: g.a.ownerId, b: g.b.ownerId, label: g.label ?? "Regular season", aMean: r1(A.m), bMean: r1(B.m), winA: phi((A.m - B.m) / Math.sqrt(A.sd ** 2 + B.sd ** 2)), result: { aPts: g.a.points, bPts: g.b.points } };
      });
  }
  const form = forms(cur.year);
  const casts: Cast[] = rows.map((g) => {
    const aFav = g.winA >= 0.5;
    const fav = aFav ? g.a : g.b, dog = aFav ? g.b : g.a;
    const favProb = aFav ? g.winA : 1 - g.winA;
    const F = form.get(fav)!, D = form.get(dog)!;
    const sky = favProb >= 0.7 ? "Clear skies" : favProb >= 0.58 ? "Partly sunny" : "Thick fog";
    return {
      ...g,
      fav,
      dog,
      favProb,
      sky,
      trap: favProb >= 0.55 && F.diff <= -5,
      upset: favProb < 0.65 && D.diff > F.diff,
    };
  });
  const all = [...form.values()];
  const hot = all.filter((f) => f.diff >= 8 || f.streak >= 3).sort((a, b) => b.diff - a.diff);
  const cold = all.filter((f) => f.diff <= -8 || f.streak <= -3).sort((a, b) => a.diff - b.diff);
  return { year: cur.year, week, mode, casts, hot, cold, form };
}
