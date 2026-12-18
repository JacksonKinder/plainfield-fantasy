// One team's roster week by week: draft day, then every week it played, with who arrived, who left and the moves behind it.
// Everything runs at build time from data/snapshot.json. The result is plain data the timeline component steps through.
import { getModel, season, teamIn, type Game, type Move } from "./league";
import { playerInfo, rawSnapshot, rosterWeeks } from "./analytics";
import { rec } from "./format";

/* eslint-disable @typescript-eslint/no-explicit-any */

export type HistoryResult = { outcome: "W" | "L" | "T"; pts: number; oppPts: number; opp: string; oppTeam: string; kind: Game["kind"] };
export type HistoryMove = { kind: Move["kind"]; partners: { ownerId: string; teamName: string }[]; gets: string[]; gives: string[]; text: string };
export type HistoryFrame = {
  week: number; // 0 = draft day
  label: string; // "Draft day", "Week 6", "Semifinals"
  bye: boolean; // sat out the week before with a first-round playoff bye
  result: HistoryResult | null; // null on draft day
  lineup: { slot: string; pid: string | null; pts: number }[]; // starters in slot order, empty on draft day
  bench: { pid: string; pts: number }[]; // everyone else on the roster, IR included
  picks: { pid: string; round: number; pick: number }[]; // draft day only
  arrived: string[];
  left: string[];
  moves: HistoryMove[]; // the moves that explain arrived and left
};
export type RosterHistory = {
  ownerId: string;
  year: number;
  teamName: string;
  record: string;
  finish: string;
  players: Record<string, { name: string; pos: string }>;
  frames: HistoryFrame[];
};

const FLEX: Record<string, string[]> = {
  FLEX: ["RB", "WR", "TE"],
  SUPER_FLEX: ["QB", "RB", "WR", "TE"],
  REC_FLEX: ["WR", "TE"],
  WRRB_FLEX: ["RB", "WR"],
};
const fits = (slot: string, pos: string) => slot === pos || (FLEX[slot]?.includes(pos) ?? false);

// The same "Name (WR, KC)" label league.ts gives players in moves, so a roster change can be matched to its move.
function moveLabel(pid: string): string {
  const p = rawSnapshot().players[pid];
  return p ? `${p.name} (${p.pos}${p.team && p.team !== "FA" ? ", " + p.team : ""})` : `Player ${pid}`;
}
const bare = (label: string) => label.replace(/ \([^)]*\)$/, "");
const list = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);

function moveText(kind: Move["kind"], gets: string[], gives: string[], partners: string[]): string {
  const g = list(gets.map(bare));
  const d = list(gives.map(bare));
  if (kind === "trade") {
    const who = list(partners);
    if (partners.length > 1) return `Traded ${d || "nothing"} for ${g || "nothing"} in a trade with ${who}.`;
    if (!gets.length) return `Traded ${d} to ${who}.`;
    if (!gives.length) return `Got ${g} from ${who} in a trade.`;
    return `Traded ${d} to ${who} for ${g}.`;
  }
  if (!gets.length) return `Dropped ${d}.`;
  const add = kind === "waiver" ? `Claimed ${g} on waivers` : `Added ${g}`;
  return gives.length ? `${add}, dropped ${d}.` : `${add}.`;
}

function finishText(year: number, ownerId: string, games: Game[]): string {
  const s = season(year);
  const t = teamIn(year, ownerId)!;
  const last = games.filter((g) => g.kind === "playoff").at(-1);
  if (!last) return t.madePlayoffs ? "In the playoffs" : s.complete || s.lastFinalWeek >= s.playoffStart - 1 ? "Missed the playoffs" : "Season in progress";
  const me = last.a.ownerId === ownerId ? last.a : last.b;
  const won = me.points > (me === last.a ? last.b : last.a).points;
  if (last.label === "Championship") return won ? "Champion" : "Runner-up";
  if (last.label === "Third place") return `Lost in the semifinals, finished ${won ? "third" : "fourth"}`;
  if (last.label === "Fifth place") return `Lost in the wild card round, finished ${won ? "fifth" : "sixth"}`;
  if (!won) return last.label === "Semifinals" ? "Lost in the semifinals" : "Lost in the wild card round";
  return "In the playoffs";
}

export function rosterHistory(ownerId: string, year: number): RosterHistory {
  const m = getModel();
  const s = season(year);
  const t = teamIn(year, ownerId)!;
  const rid = t.rosterId;
  const slots = s.rosterPositions.filter((p) => p !== "BN" && p !== "IR" && p !== "TAXI");
  const games = m.games.filter((g) => g.season === year && (g.a.rosterId === rid || g.b.rosterId === rid)).sort((a, b) => a.week - b.week);
  const weeks = new Map(rosterWeeks().filter((r) => r.season === year && r.rosterId === rid).map((r) => [r.week, r]));
  const moves = m.moves.filter((mv) => mv.season === year && mv.teams.some((x) => x.rosterId === rid)).sort((a, b) => a.when - b.when);
  const nameOf = (id: string) => teamIn(year, id)?.teamName ?? "another team";

  const raw = rawSnapshot().seasons.find((x: any) => Number(x.league.season) === year);
  const draft = (raw.drafts ?? []).find((d: any) => d.picks?.length);
  const picks: HistoryFrame["picks"] = (draft?.picks ?? [])
    .filter((p: any) => p.roster_id === rid)
    .map((p: any) => ({ pid: String(p.player_id), round: p.round, pick: p.pick_no }))
    .sort((a: { pick: number }, b: { pick: number }) => a.pick - b.pick);

  const frames: HistoryFrame[] = [
    { week: 0, label: "Draft day", bye: false, result: null, lineup: [], bench: [], picks, arrived: [], left: [], moves: [] },
  ];
  let prev = picks.map((p) => p.pid);
  let prevWeek = 0;
  const firstPlayoff = games.find((g) => g.kind === "playoff");
  for (const g of games) {
    const rw = weeks.get(g.week)!;
    const me = g.a.rosterId === rid ? g.a : g.b;
    const opp = me === g.a ? g.b : g.a;

    // Sleeper lists starters in slot order. An empty slot is left out, so line each starter up with the next slot it can fill.
    const lineup: HistoryFrame["lineup"] = slots.map((slot) => ({ slot, pid: null, pts: 0 }));
    let at = 0;
    for (const pid of rw.starters) {
      if (rw.starters.length < slots.length) while (at < slots.length && !fits(slots[at], playerInfo(pid).pos)) at++;
      if (at >= slots.length) break;
      lineup[at] = { slot: slots[at], pid, pts: rw.pp[pid] ?? 0 };
      at++;
    }
    const starting = new Set(lineup.map((x) => x.pid));
    const bench = rw.players.filter((pid) => !starting.has(pid)).map((pid) => ({ pid, pts: rw.pp[pid] ?? 0 }));

    const now = new Set(rw.players);
    const before = new Set(prev);
    const arrived = rw.players.filter((pid) => !before.has(pid));
    const left = prev.filter((pid) => !now.has(pid));

    // The roster diff is the truth. A move made in a week can land in that week's roster or the next one, so look back to the previous frame.
    const explain = (pid: string, side: "gets" | "gives") =>
      moves.filter((mv) => mv.week >= prevWeek && mv.week <= g.week && mv.teams.find((x) => x.rosterId === rid)![side].includes(moveLabel(pid))).at(-1);
    const used = new Set([...arrived.map((pid) => explain(pid, "gets")), ...left.map((pid) => explain(pid, "gives"))].filter((mv): mv is Move => !!mv));
    const frameMoves = [...used]
      .sort((a, b) => a.when - b.when)
      .map((mv) => {
        const side = mv.teams.find((x) => x.rosterId === rid)!;
        const partners = mv.kind === "trade" ? mv.teams.filter((x) => x.rosterId !== rid).map((x) => ({ ownerId: x.ownerId, teamName: nameOf(x.ownerId) })) : [];
        return { kind: mv.kind, partners, gets: side.gets, gives: side.gives, text: moveText(mv.kind, side.gets, side.gives, partners.map((p) => p.teamName)) };
      });

    frames.push({
      week: g.week,
      label: g.label ?? `Week ${g.week}`,
      bye: g === firstPlayoff && g.week > s.playoffStart && !games.some((x) => x.week === s.playoffStart),
      result: {
        outcome: me.points > opp.points ? "W" : me.points < opp.points ? "L" : "T",
        pts: me.points,
        oppPts: opp.points,
        opp: opp.ownerId,
        oppTeam: nameOf(opp.ownerId),
        kind: g.kind,
      },
      lineup,
      bench,
      picks: [],
      arrived,
      left,
      moves: frameMoves,
    });
    prev = rw.players;
    prevWeek = g.week;
  }

  const players: RosterHistory["players"] = {};
  for (const f of frames)
    for (const pid of [...f.picks.map((p) => p.pid), ...f.lineup.flatMap((x) => (x.pid ? [x.pid] : [])), ...f.bench.map((x) => x.pid), ...f.left]) {
      const p = playerInfo(pid);
      players[pid] ??= { name: p.name, pos: p.pos };
    }

  return { ownerId, year, teamName: t.teamName, record: rec(t.wins, t.losses, t.ties), finish: finishText(year, ownerId, games), players, frames };
}

/** Every (manager, season) pair that has a team, for static params. */
export function rosterHistoryParams(): { id: string; year: string }[] {
  return getModel().seasons.flatMap((s) => s.teams.map((t) => ({ id: t.ownerId, year: String(s.year) })));
}
