// The "What's new" feed and the data behind the My team view. Built at build time from the same two data files as every other page.
import { getModel, manager, isLeagueGame, type Move } from "./league";
import { hasNfl, rosterUsage } from "./nfl";
import { f1 } from "./format";

export type FeedKind = "matchup" | "result" | "highlight" | "trade" | "move" | "injury" | "recap";
export type FeedItem = { id: string; kind: FeedKind; text: string; owners: string[]; href?: string };
export type FeedWeek = { week: number; title: string; items: FeedItem[] };
export type Feed = { season: number; asOf: string; weeks: FeedWeek[] };

const name = (id: string) => manager(id).name;
const list = (xs: string[]) => (xs.length ? xs.join(", ") : "nothing");

export function moveLine(mv: Move): string {
  if (mv.kind === "trade") {
    return `Trade: ${mv.teams.map((t) => `${name(t.ownerId)} gets ${list(t.gets)}`).join("; ")}.`;
  }
  const t = mv.teams[0];
  const verb = mv.kind === "waiver" ? "won a waiver claim for" : "added";
  if (!t.gets.length) return `${name(t.ownerId)} dropped ${list(t.gives)}.`;
  return `${name(t.ownerId)} ${verb} ${list(t.gets)}${t.gives.length ? `, dropping ${list(t.gives)}` : ""}.`;
}

export function buildFeed(): Feed {
  const m = getModel();
  const cur = m.current;
  const y = cur.year;
  const scored = [...new Set(m.games.filter((g) => g.season === y).map((g) => g.week))].sort((a, b) => b - a).slice(0, 3);
  const weekSet = new Set<number>(scored);
  const hasMovesNow = m.moves.some((mv) => mv.season === y && mv.week === m.nflWeek);
  if (hasMovesNow || cur.bracket.some((b) => b.week === m.nflWeek)) weekSet.add(m.nflWeek);
  const weeks = [...weekSet].sort((a, b) => b - a);

  const out: FeedWeek[] = weeks.map((week) => {
    const items: FeedItem[] = [];
    const isNow = week === m.nflWeek && !scored.includes(week);

    // Games that have not been played yet (playoff bracket).
    if (isNow) {
      for (const b of cur.bracket.filter((x) => x.week === week)) {
        const [s1, s2] = b.slots;
        const owners = [s1.ownerId, s2.ownerId].filter((x): x is string => !!x);
        const a = s1.ownerId ? name(s1.ownerId) : (s1.from ?? "TBD");
        const c = s2.ownerId ? name(s2.ownerId) : (s2.from ?? "TBD");
        if (b.label === "Third place" || b.label === "Fifth place") continue;
        items.push({ id: `bk-${week}-${b.id}`, kind: "matchup", text: `${b.label}: ${a} plays ${c}.`, owners, href: "/" });
      }
    }

    // Finished games.
    const games = m.games.filter((g) => g.season === y && g.week === week);
    for (const g of games) {
      const [w, l] = g.a.points >= g.b.points ? [g.a, g.b] : [g.b, g.a];
      const tag = g.kind === "consolation" ? " (consolation)" : g.label && g.kind === "playoff" ? ` (${g.label.toLowerCase()})` : "";
      const text =
        g.a.points === g.b.points
          ? `${name(g.a.ownerId)} and ${name(g.b.ownerId)} tied at ${f1(g.a.points)}${tag}.`
          : `${name(w.ownerId)} beat ${name(l.ownerId)}, ${f1(w.points)} to ${f1(l.points)}${tag}.`;
      items.push({ id: `g-${week}-${g.a.rosterId}`, kind: "result", text, owners: [g.a.ownerId, g.b.ownerId], href: `/recaps/${y}` });
    }
    const sides = games.flatMap((g) => [g.a, g.b]);
    if (sides.length) {
      const top = sides.reduce((a, b) => (b.points > a.points ? b : a));
      items.unshift({ id: `top-${week}`, kind: "highlight", text: `High score of week ${week}: ${name(top.ownerId)} with ${f1(top.points)}.`, owners: [top.ownerId] });
    }
    const league = games.filter(isLeagueGame).filter((g) => g.a.points !== g.b.points);
    if (league.length) {
      const close = league.reduce((a, b) => (Math.abs(b.a.points - b.b.points) < Math.abs(a.a.points - a.b.points) ? b : a));
      const margin = Math.abs(close.a.points - close.b.points);
      if (margin < 5)
        items.splice(1, 0, {
          id: `close-${week}`,
          kind: "highlight",
          text: `Closest game of week ${week}: ${name(close.a.ownerId)} and ${name(close.b.ownerId)} were ${f1(margin)} points apart.`,
          owners: [close.a.ownerId, close.b.ownerId],
        });
    }

    // Trades first, then waiver claims and free-agent moves.
    const moves = m.moves.filter((mv) => mv.season === y && mv.week === week);
    for (const mv of [...moves.filter((x) => x.kind === "trade"), ...moves.filter((x) => x.kind !== "trade")].slice(0, 14)) {
      items.push({ id: `mv-${mv.when}-${mv.teams[0]?.rosterId}`, kind: mv.kind === "trade" ? "trade" : "move", text: moveLine(mv), owners: mv.teams.map((t) => t.ownerId), href: `/transactions/${y}/${week}` });
    }

    if (scored.includes(week)) items.push({ id: `rc-${week}`, kind: "recap", text: `The week ${week} recap and awards are ready.`, owners: [], href: `/recaps/${y}` });

    return { week, title: isNow ? `Week ${week}: coming up` : `Week ${week}`, items };
  });

  // Injury lines on current rosters (nflverse, updated with each data refresh).
  if (hasNfl()) {
    const injured = Object.values(m.managers)
      .filter((x) => x.active)
      .flatMap((x) => rosterUsage(x.id).filter((l) => l.injury).map((l) => ({ owner: x.id, l })));
    if (injured.length) {
      const top = out[0] ?? { week: m.nflWeek, title: `Week ${m.nflWeek}`, items: [] };
      const items: FeedItem[] = injured.map(({ owner, l }) => ({
        id: `inj-${l.gsis}`,
        kind: "injury",
        text: `${l.name} (${l.pos}, ${l.team}) is ${l.injury.toLowerCase()}. On ${name(owner)}'s roster.`,
        owners: [owner],
        href: `/teams/${encodeURIComponent(owner)}`,
      }));
      top.items.unshift(...items);
      if (!out.length) out.push(top);
    }
  }

  return { season: y, asOf: m.generatedAt, weeks: out };
}

export type TeamCard = {
  id: string;
  name: string;
  color: string;
  avatar: string | null;
  teamName: string;
  record: string;
  rank: number;
  pf: string;
  status: string;
  thisWeek: { label: string; opponent: string } | null;
  lastGame: { week: number; text: string; win: boolean | null } | null;
  injuries: string[];
  moves: { week: number; text: string }[];
};

export function teamCards(): TeamCard[] {
  const m = getModel();
  const cur = m.current;
  return cur.teams
    .filter((t) => manager(t.ownerId).active)
    .map((t) => {
      const id = t.ownerId;
      const me = manager(id);
      const bk = cur.bracket.find((b) => b.week === m.nflWeek && b.slots.some((s) => s.ownerId === id) && b.label !== "Third place" && b.label !== "Fifth place");
      const other = bk?.slots.find((s) => s.ownerId !== id);
      const mine = m.games.filter((g) => g.season === cur.year && (g.a.ownerId === id || g.b.ownerId === id));
      const last = mine.sort((a, b) => b.week - a.week)[0];
      let lastGame: TeamCard["lastGame"] = null;
      if (last) {
        const my = last.a.ownerId === id ? last.a : last.b;
        const op = my === last.a ? last.b : last.a;
        const win = my.points === op.points ? null : my.points > op.points;
        lastGame = {
          week: last.week,
          win,
          text: `${win === null ? "Tied" : win ? "Won" : "Lost"} ${f1(my.points)} to ${f1(op.points)} against ${name(op.ownerId)}.`,
        };
      }
      return {
        id,
        name: me.name,
        color: me.color,
        avatar: me.avatar,
        teamName: t.teamName,
        record: `${t.wins}-${t.losses}${t.ties ? `-${t.ties}` : ""}`,
        rank: t.rank,
        pf: f1(t.pf),
        status: cur.complete ? (t.finish === 1 ? "Champion" : t.madePlayoffs ? "Made the playoffs" : "Missed the playoffs") : t.madePlayoffs ? "In the playoffs" : "Out of the playoffs",
        thisWeek: bk ? { label: bk.label, opponent: other?.ownerId ? name(other.ownerId) : (other?.from ?? "To be decided") } : null,
        lastGame,
        injuries: hasNfl() ? rosterUsage(id).filter((l) => l.injury).map((l) => `${l.name} (${l.pos}): ${l.injury.toLowerCase()}`) : [],
        moves: m.moves
          .filter((mv) => mv.season === cur.year && mv.teams.some((x) => x.ownerId === id))
          .slice(0, 5)
          .map((mv) => ({ week: mv.week, text: moveLine(mv) })),
      };
    });
}
