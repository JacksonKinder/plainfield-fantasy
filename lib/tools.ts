// Data for the interactive tools (trade analyzer, keeper helper, scenario builder).
import { getModel, manager } from "./league";
import { playerIndex } from "./lists";
import { hasNfl, rosterUsage, sleeperIdOf, type Line } from "./nfl";
import { teamParams } from "./series";

export type TradePlayer = { id: string; name: string; pos: string; team: string; val: number; ppg: number; last4: number; injury: string };
export function tradeRosters() {
  if (!hasNfl()) return {};
  const m = getModel();
  const out: Record<string, { name: string; color: string; players: TradePlayer[] }> = {};
  for (const t of m.current.teams) {
    const mg = manager(t.ownerId);
    out[t.ownerId] = {
      name: mg.name,
      color: mg.color,
      players: rosterUsage(t.ownerId).map((l: Line) => ({ id: l.gsis, name: l.name, pos: l.pos, team: l.team, val: Math.round((0.5 * l.ppg + 0.5 * l.last4) * 10) / 10, ppg: l.ppg, last4: l.last4, injury: l.injury })),
    };
  }
  return out;
}

export function keeperTable() {
  if (!hasNfl()) return [];
  const m = getModel();
  const year = m.current.year;
  const idx = playerIndex();
  const all = m.current.teams.flatMap((t) => rosterUsage(t.ownerId).map((l) => ({ l, owner: t.ownerId })));
  const ranked = [...all].sort((a, b) => b.l.ppg - a.l.ppg);
  const rankOf = new Map(ranked.map((x, i) => [x.l.gsis, i + 1]));
  return m.current.teams.map((t) => ({
    ownerId: t.ownerId,
    rows: all
      .filter((x) => x.owner === t.ownerId)
      .flatMap(({ l }) => {
        const sid = sleeperIdOf(l.gsis);
        const d = sid ? idx.get(sid)?.drafted.find((x) => x.year === year) : undefined;
        if (!d) return [];
        const implied = Math.max(1, Math.ceil((rankOf.get(l.gsis) ?? 180) / 12));
        return [{ name: l.name, pos: l.pos, drafted: d.round, implied, surplus: d.round - implied, ppg: l.ppg }];
      })
      .sort((a, b) => b.surplus - a.surplus),
  }));
}

export function scenarioData() {
  const m = getModel();
  const cur = m.current;
  const p = teamParams(cur.year);
  return {
    games: cur.bracket.map((g) => ({ id: g.id, round: g.round, week: g.week, label: g.label, slots: g.slots.map((s) => ({ ownerId: s.ownerId, from: s.from })), winner: g.winner })),
    params: Object.fromEntries([...p.entries()].map(([k, v]) => [k, v])),
    names: Object.fromEntries(cur.teams.map((t) => [t.ownerId, { team: t.teamName, name: manager(t.ownerId).name, seed: t.rank }])),
  };
}
