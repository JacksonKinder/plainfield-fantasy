// Tables available as CSV and JSON downloads at /export/<name>.csv and /export/<name>.json
import { getModel, manager } from "./league";
import { careers } from "./stats";
import { pickups, trades } from "./analytics";

export type Row = Record<string, string | number>;

export function exportTables(): Record<string, Row[]> {
  const m = getModel();
  const out: Record<string, Row[]> = {};
  for (const s of m.seasons)
    out[`standings-${s.year}`] = s.teams.map((t) => ({
      rank: t.rank, team: t.teamName, manager: manager(t.ownerId).name, wins: t.wins, losses: t.losses, ties: t.ties,
      points_for: t.pf, points_against: t.pa, luck: t.luck, finish: t.finish ?? "", made_playoffs: t.madePlayoffs ? "yes" : "no",
    }));
  out.games = m.games.map((g) => ({
    season: g.season, week: g.week, kind: g.kind, label: g.label ?? "",
    manager_a: manager(g.a.ownerId).name, points_a: g.a.points, manager_b: manager(g.b.ownerId).name, points_b: g.b.points,
  }));
  out.careers = careers().map((c) => ({
    manager: manager(c.id).name, seasons: c.seasons, wins: c.wins, losses: c.losses, ties: c.ties, points_for: Math.round(c.pf * 100) / 100,
    titles: c.titles, runner_ups: c.runnerUps, playoff_trips: c.playoffs, luck: Math.round(c.luck * 100) / 100,
  }));
  out.moves = m.moves.flatMap((mv) =>
    mv.teams.map((t) => ({ season: mv.season, week: mv.week, kind: mv.kind, manager: manager(t.ownerId).name, gets: t.gets.join("; "), gives: t.gives.join("; ") })),
  );
  out.trades = trades().rows.map((r) => ({
    season: r.season, week: r.week, winner: r.winner ? manager(r.winner).name : "", margin_points: r.margin,
    side_a: r.sides[0] ? manager(r.sides[0].ownerId).name : "", side_a_net: r.sides[0]?.net ?? "", side_b: r.sides[1] ? manager(r.sides[1].ownerId).name : "", side_b_net: r.sides[1]?.net ?? "",
  }));
  out.pickups = pickups().all.map((p) => ({ season: p.season, week: p.week, manager: manager(p.ownerId).name, player_id: p.pid, kind: p.kind, started_points: p.started, total_points: p.total, starts: p.weeksStarted }));
  return out;
}

export function toCsv(rows: Row[]): string {
  if (!rows.length) return "";
  const cols = Object.keys(rows[0]);
  const esc = (v: string | number) => {
    const s = String(v ?? "");
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [cols.join(","), ...rows.map((r) => cols.map((c) => esc(r[c])).join(","))].join("\n");
}
