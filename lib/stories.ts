// Phase 4: stories. Weekly awards and recaps, badges, yearbook, hall of shame.
// All text is written from templates, so it costs nothing and never invents a number.
import { getModel, season as seasonView, manager, teamIn, type Game } from "./league";
import { careers, gameRecords, seasonRecords, streaks } from "./stats";
import { draftLab, eloRatings, lineups, pickups, pLabel, rosterWeeks, trades } from "./analytics";

const f2 = (n: number) => n.toFixed(2);
const f1 = (n: number) => n.toFixed(1);
const name = (id: string) => manager(id).name;
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

export type Award = { title: string; who: string; text: string };
export type WeekStory = {
  year: number;
  week: number;
  label: string;
  paragraphs: string[];
  awards: Award[];
  banter: string[];
};

function finishedGames(): Game[] {
  const m = getModel();
  return m.games.filter((g) => {
    if (g.kind === "consolation") return false;
    const s = m.seasons.find((x) => x.year === g.season)!;
    return s.complete || (m.nflWeek > 0 ? g.week < m.nflWeek : g.week < s.latestWeek);
  });
}

/* ---------- weekly stories ---------- */
export function weeklyStories(year: number): WeekStory[] {
  const m = getModel();
  const s = seasonView(year);
  const all = finishedGames().filter((g) => g.season === year);
  const weeks = [...new Set(all.map((g) => g.week))].sort((a, b) => b - a);
  const lw = lineups(year).weeks;
  const rws = rosterWeeks().filter((r) => r.season === year);
  const tn = (id: string) => teamIn(year, id)?.teamName ?? name(id);

  return weeks.map((w) => {
    const gs = all.filter((g) => g.week === w);
    const rows = gs.flatMap((g) => [
      { o: g.a.ownerId, pts: g.a.points, opp: g.b.ownerId, oppPts: g.b.points },
      { o: g.b.ownerId, pts: g.b.points, opp: g.a.ownerId, oppPts: g.a.points },
    ]);
    const label = gs.find((g) => g.label && g.label !== "Wild card")?.label ?? (gs.some((g) => g.label) ? "Wild card round" : "Regular season");
    const avg = mean(rows.map((r) => r.pts));
    const top = [...rows].sort((a, b) => b.pts - a.pts)[0];
    const low = [...rows].sort((a, b) => a.pts - b.pts)[0];
    const winners = rows.filter((r) => r.pts > r.oppPts);
    const losers = rows.filter((r) => r.pts < r.oppPts);
    const blow = [...winners].sort((a, b) => b.pts - b.oppPts - (a.pts - a.oppPts))[0];
    const close = [...winners].sort((a, b) => a.pts - a.oppPts - (b.pts - b.oppPts))[0];
    const badBeat = [...losers].sort((a, b) => b.pts - a.pts)[0];
    const luckyWin = [...winners].sort((a, b) => a.pts - b.pts)[0];

    // Best player and best benched player this week.
    let star: { o: string; pid: string; pts: number } | null = null;
    let benchHero: { o: string; pid: string; pts: number } | null = null;
    for (const rw of rws.filter((r) => r.week === w)) {
      if (!gs.some((g) => g.a.rosterId === rw.rosterId || g.b.rosterId === rw.rosterId)) continue;
      for (const pid of rw.starters) {
        const p = rw.pp[pid] ?? 0;
        if (!star || p > star.pts) star = { o: rw.ownerId, pid, pts: p };
      }
      for (const pid of rw.players) {
        if (rw.starters.includes(pid)) continue;
        const p = rw.pp[pid] ?? 0;
        if (!benchHero || p > benchHero.pts) benchHero = { o: rw.ownerId, pid, pts: p };
      }
    }
    const blunder = [...lw.filter((x) => x.week === w)].sort((a, b) => b.gap - a.gap)[0];

    const paragraphs: string[] = [];
    paragraphs.push(
      `${tn(top.o)} had the highest score of the week with ${f2(top.pts)} points${
        top.pts > top.oppPts ? `, beating ${tn(top.opp)} ${f2(top.pts)} to ${f2(top.oppPts)}` : `, but still lost to ${tn(top.opp)}`
      }.`,
    );
    if (blow && close && (blow.o !== close.o || blow.opp !== close.opp)) {
      paragraphs.push(
        `The biggest blowout was ${tn(blow.o)} over ${tn(blow.opp)} by ${f2(blow.pts - blow.oppPts)}. The closest game was ${tn(close.o)} over ${tn(close.opp)} by ${f2(close.pts - close.oppPts)}.`,
      );
    } else if (blow) {
      paragraphs.push(`${tn(blow.o)} beat ${tn(blow.opp)} by ${f2(blow.pts - blow.oppPts)}.`);
    }
    if (star) paragraphs.push(`${pLabel(star.pid)} was the top starter of the week with ${f1(star.pts)} points for ${name(star.o)}.`);
    if (blunder && blunder.gap >= 20)
      paragraphs.push(
        `${name(blunder.ownerId)} left ${f1(blunder.gap)} points on the bench. ${blunder.benchedStars.slice(0, 2).join(" and ")} sat while ${blunder.startedDuds
          .slice(0, 2)
          .join(" and ")} started.`,
      );

    const awards: Award[] = [];
    awards.push({ title: "Team of the week", who: top.o, text: `${f2(top.pts)} points` });
    if (star) awards.push({ title: "Player of the week", who: star.o, text: `${pLabel(star.pid)}, ${f1(star.pts)} points` });
    if (close) awards.push({ title: "Heartbreaker", who: close.opp, text: `Lost by ${f2(close.pts - close.oppPts)} to ${name(close.o)}` });
    if (badBeat) awards.push({ title: "Bad beat", who: badBeat.o, text: `Scored ${f2(badBeat.pts)} and still lost` });
    if (luckyWin) awards.push({ title: "Lucky win", who: luckyWin.o, text: `Won with just ${f2(luckyWin.pts)}` });
    if (blunder && blunder.gap > 0) awards.push({ title: "Lineup regret", who: blunder.ownerId, text: `${f1(blunder.gap)} points left on the bench` });
    if (benchHero && benchHero.pts > 15) awards.push({ title: "Bench hero", who: benchHero.o, text: `${pLabel(benchHero.pid)} scored ${f1(benchHero.pts)} on the bench` });

    const banter: string[] = [];
    if (close && close.pts - close.oppPts < 1) banter.push(`${name(close.opp)} lost by ${f2(close.pts - close.oppPts)} points. That is less than a single catch.`);
    if (low) banter.push(`${tn(low.o)} scored ${f2(low.pts)}, the lowest score of the week.`);
    if (badBeat && badBeat.pts > avg) banter.push(`${name(badBeat.o)} scored ${f2(badBeat.pts)}, above the league average, and still lost. Brutal.`);
    if (blunder && blunder.gap >= 30 && blunder.benchedStars[0]) banter.push(`${name(blunder.ownerId)} benched ${blunder.benchedStars[0]}. Bold strategy.`);
    if (luckyWin && luckyWin.pts < avg - 10) banter.push(`${name(luckyWin.o)} won with ${f2(luckyWin.pts)}, the lowest winning score. A win is a win.`);

    void m;
    void s;
    return { year, week: w, label, paragraphs, awards, banter: banter.slice(0, 4) };
  });
}

/* ---------- badges ---------- */
export type Badge = { id: string; title: string; blurb: string; holders: { ownerId: string; detail: string }[] };

export function achievements(): Badge[] {
  const m = getModel();
  const cs = careers();
  const gs = finishedGames();
  const count = (pred: (g: Game) => { id: string }[]) => {
    const map = new Map<string, number>();
    for (const g of gs) for (const x of pred(g)) map.set(x.id, (map.get(x.id) ?? 0) + 1);
    return [...map.entries()].sort((a, b) => b[1] - a[1]);
  };
  const plural = (n: number, w: string, many = `${w}s`) => `${n} ${n === 1 ? w : many}`;
  const badges: Badge[] = [];
  const add = (id: string, title: string, blurb: string, holders: { ownerId: string; detail: string }[]) => {
    if (holders.length) badges.push({ id, title, blurb, holders });
  };

  add("champion", "Champion", "Won the league title.", cs.filter((c) => c.titles > 0).map((c) => ({ ownerId: c.id, detail: plural(c.titles, "title") })));
  add("bridesmaid", "Always a bridesmaid", "Lost the championship game two or more times.", cs.filter((c) => c.runnerUps >= 2).map((c) => ({ ownerId: c.id, detail: plural(c.runnerUps, "runner-up finish", "runner-up finishes") })));
  add("sniper", "Sniper", "Won a game by less than one point.", count((g) => (Math.abs(g.a.points - g.b.points) < 1 ? [{ id: (g.a.points > g.b.points ? g.a : g.b).ownerId }] : [])).map(([ownerId, n]) => ({ ownerId, detail: plural(n, "win") })));
  add("heartbreak", "Heartbreak kid", "Lost a game by less than one point.", count((g) => (Math.abs(g.a.points - g.b.points) < 1 ? [{ id: (g.a.points > g.b.points ? g.b : g.a).ownerId }] : [])).map(([ownerId, n]) => ({ ownerId, detail: plural(n, "loss", "losses") })));
  add("explosion", "Big bang", "Scored 175 or more points in one game.", count((g) => [g.a, g.b].filter((x) => x.points >= 175).map((x) => ({ id: x.ownerId }))).map(([ownerId, n]) => ({ ownerId, detail: plural(n, "game") })));

  const done = m.seasons.filter((s) => s.complete);
  const basement = new Map<string, number>();
  const tiger: { ownerId: string; detail: string }[] = [];
  for (const s of done) {
    const last = s.teams[s.teams.length - 1];
    basement.set(last.ownerId, (basement.get(last.ownerId) ?? 0) + 1);
    const topPf = [...s.teams].sort((a, b) => b.pf - a.pf)[0];
    if (!topPf.madePlayoffs) tiger.push({ ownerId: topPf.ownerId, detail: `${s.year}: led the league in points but missed the playoffs` });
  }
  add("basement", "Basement dweller", "Finished dead last in a season.", [...basement.entries()].map(([ownerId, n]) => ({ ownerId, detail: plural(n, "season") })));
  add("tiger", "Paper tiger", "Scored the most points in the league and still missed the playoffs.", tiger);
  add("ironman", "Iron man", "Made the playoffs in every season they played (4 or more seasons).", cs.filter((c) => c.seasons >= 4 && c.playoffs === c.seasons).map((c) => ({ ownerId: c.id, detail: `${c.playoffs} of ${c.seasons} seasons` })));

  const wz = pickups().leaders[0];
  if (wz) add("waiver", "Waiver wizard", "Got the most points from waiver and free-agent pickups who started.", [{ ownerId: wz.ownerId, detail: `${f1(wz.started)} points from pickups` }]);
  const ts = trades().leaderboard.filter((b) => b.trades >= 3)[0];
  if (ts) add("trade", "Trade shark", "The biggest total gain across all trades (minimum 3 trades).", [{ ownerId: ts.ownerId, detail: `${ts.net > 0 ? "+" : ""}${f1(ts.net)} net points` }]);

  const draftTotals = new Map<string, number>();
  const eff = new Map<string, number[]>();
  for (const s of m.seasons) {
    for (const g of draftLab(s.year)?.grades ?? []) draftTotals.set(g.ownerId, (draftTotals.get(g.ownerId) ?? 0) + g.total);
    for (const t of lineups(s.year).teams) eff.set(t.ownerId, [...(eff.get(t.ownerId) ?? []), t.efficiency]);
  }
  const ds = [...draftTotals.entries()].sort((a, b) => b[1] - a[1])[0];
  if (ds) add("draft", "Draft savant", "The most points gained from drafting, added up over every draft.", [{ ownerId: ds[0], detail: `+${f1(ds[1])} points of draft value` }]);
  const pf = [...eff.entries()].filter(([, v]) => v.length >= 2).map(([id, v]) => [id, mean(v)] as const).sort((a, b) => b[1] - a[1])[0];
  if (pf) add("perfect", "Perfectionist", "Sets the best lineup on average (lineup efficiency).", [{ ownerId: pf[0], detail: `${(pf[1] * 100).toFixed(1)}% efficient` }]);

  const byLuck = [...cs].sort((a, b) => b.luck - a.luck);
  add("lucky", "Lucky charm", "The luckiest career schedule.", byLuck[0] ? [{ ownerId: byLuck[0].id, detail: `${byLuck[0].luck > 0 ? "+" : ""}${f1(byLuck[0].luck)} wins from luck` }] : []);
  const unlucky = byLuck[byLuck.length - 1];
  add("hardluck", "Hard luck", "The unluckiest career schedule.", unlucky ? [{ ownerId: unlucky.id, detail: `${f1(unlucky.luck)} wins from luck` }] : []);
  const sk = streaks().win[0];
  if (sk) add("streak", "Streak king", "The longest winning streak in league history.", [{ ownerId: sk.ownerId, detail: `${sk.length} wins in a row` }]);
  const pm = cs.filter((c) => c.seasons >= 3).map((c) => [c.id, c.pf / c.seasons] as const).sort((a, b) => b[1] - a[1])[0];
  if (pm) add("points", "Points machine", "The most points scored per season (3 or more seasons).", [{ ownerId: pm[0], detail: `${f1(pm[1])} per season` }]);
  const elo = [...eloRatings().entries()].filter(([id]) => manager(id).active).sort((a, b) => b[1].rating - a[1].rating)[0];
  if (elo) add("elo", "Elo king", "The highest Elo rating among current managers.", [{ ownerId: elo[0], detail: `${Math.round(elo[1].rating)} Elo` }]);
  return badges;
}

export function badgesFor(ownerId: string) {
  return achievements()
    .filter((b) => b.holders.some((h) => h.ownerId === ownerId))
    .map((b) => ({ title: b.title, blurb: b.blurb, detail: b.holders.find((h) => h.ownerId === ownerId)!.detail }));
}

/* ---------- yearbook ---------- */
export function yearbook(year: number) {
  const m = getModel();
  const s = seasonView(year);
  const t = s.teams;
  const tn = (id: string) => teamIn(year, id)?.teamName ?? name(id);
  const pick = <T,>(xs: T[], cmp: (a: T, b: T) => number) => [...xs].sort(cmp)[0];
  const awards: Award[] = [];
  const best = t[0];
  awards.push({ title: "Best record", who: best.ownerId, text: `${best.wins}-${best.losses}` });
  const hi = pick(t, (a, b) => b.pf - a.pf);
  awards.push({ title: "Highest scoring team", who: hi.ownerId, text: `${f1(hi.pf)} points` });
  const lucky = pick(t, (a, b) => b.luck - a.luck);
  awards.push({ title: "Luckiest team", who: lucky.ownerId, text: `${lucky.luck > 0 ? "+" : ""}${f1(lucky.luck)} wins from luck` });
  const unlucky = pick(t, (a, b) => a.luck - b.luck);
  awards.push({ title: "Unluckiest team", who: unlucky.ownerId, text: `${f1(unlucky.luck)} wins from luck` });
  const steady = pick(t, (a, b) => a.weeklyStdev - b.weeklyStdev);
  awards.push({ title: "Most consistent", who: steady.ownerId, text: `±${f1(steady.weeklyStdev)} point swing` });
  const eff = lineups(year).teams[0];
  if (eff) awards.push({ title: "Best lineup manager", who: eff.ownerId, text: `${(eff.efficiency * 100).toFixed(1)}% lineup efficiency` });
  const dl = draftLab(year);
  if (dl?.grades[0]) awards.push({ title: "Best draft", who: dl.grades[0].ownerId, text: `${dl.grades[0].total > 0 ? "+" : ""}${f1(dl.grades[0].total)} points of value` });
  const byOwner = new Map<string, number>();
  for (const p of pickups().all.filter((x) => x.season === year)) byOwner.set(p.ownerId, (byOwner.get(p.ownerId) ?? 0) + p.started);
  const wiz = [...byOwner.entries()].sort((a, b) => b[1] - a[1])[0];
  if (wiz) awards.push({ title: "Waiver wizard", who: wiz[0], text: `${f1(wiz[1])} points from pickups` });
  const tr = trades().rows.filter((r) => r.season === year && r.winner).sort((a, b) => b.margin - a.margin)[0];
  if (tr) awards.push({ title: "Trade of the year", who: tr.winner!, text: `Won a trade by ${f1(tr.margin)} points` });

  const gs = finishedGames().filter((g) => g.season === year);
  const lines = gs.flatMap((g) => [
    { o: g.a.ownerId, pts: g.a.points, opp: g.b.ownerId, oppPts: g.b.points, week: g.week },
    { o: g.b.ownerId, pts: g.b.points, opp: g.a.ownerId, oppPts: g.a.points, week: g.week },
  ]);
  const wins = lines.filter((l) => l.pts > l.oppPts);
  const moment = (title: string, l: (typeof lines)[number] | undefined, text: string) => (l ? { title, week: l.week, text } : null);
  const hiL = pick(lines, (a, b) => b.pts - a.pts);
  const loL = pick(lines.filter((l) => l.pts > 0), (a, b) => a.pts - b.pts);
  const bw = pick(wins, (a, b) => b.pts - b.oppPts - (a.pts - a.oppPts));
  const cl = pick(wins, (a, b) => a.pts - a.oppPts - (b.pts - b.oppPts));
  const moments = [
    moment("Highest score", hiL, hiL && `${tn(hiL.o)} scored ${f2(hiL.pts)} against ${tn(hiL.opp)}`),
    moment("Lowest score", loL, loL && `${tn(loL.o)} scored ${f2(loL.pts)} against ${tn(loL.opp)}`),
    moment("Biggest blowout", bw, bw && `${tn(bw.o)} beat ${tn(bw.opp)} ${f2(bw.pts)} to ${f2(bw.oppPts)}`),
    moment("Closest game", cl, cl && `${tn(cl.o)} beat ${tn(cl.opp)} by ${f2(cl.pts - cl.oppPts)}`),
  ].filter(Boolean) as { title: string; week: number; text: string }[];

  void m;
  return { year, complete: s.complete, champion: s.champion, runnerUp: s.runnerUp, third: s.third, teams: t, awards, moments, bracket: s.bracket };
}

/* ---------- hall of shame ---------- */
export function hallOfShame() {
  const m = getModel();
  const g = gameRecords();
  const blunders = m.seasons
    .flatMap((s) => lineups(s.year).mistakes)
    .sort((a, b) => b.gap - a.gap)
    .slice(0, 8);
  const worstTrades = trades()
    .rows.flatMap((r) => r.sides.filter((x) => r.winner && r.winner !== x.ownerId).map((x) => ({ ...x, season: r.season, week: r.week })))
    .sort((a, b) => a.net - b.net)
    .slice(0, 8);
  const busts = m.seasons
    .flatMap((s) => (draftLab(s.year)?.busts ?? []).map((p) => ({ ...p, season: s.year })))
    .sort((a, b) => a.value - b.value)
    .slice(0, 8);
  const sr = seasonRecords();
  const sloppy = m.seasons
    .filter((s) => s.complete)
    .flatMap((s) => lineups(s.year).teams.map((t) => ({ ...t, season: s.year })))
    .sort((a, b) => a.efficiency - b.efficiency)
    .slice(0, 5);
  return { lowest: g.lowest.slice(0, 8), blunders, worstTrades, busts, unlucky: sr.unluckiest, fewest: sr.fewestPoints, sloppy, losing: streaks().loss };
}
