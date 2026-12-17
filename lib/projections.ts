// SmartDraftBoard week projections (data/sdb-week.json), with the Plainfield manager who rosters each player.
import data from "@/data/sdb-week.json";
import muffed from "@/data/muffed.json";
import { getModel } from "@/lib/league";

export type ProjRow = {
  rank: number;
  name: string;
  team: string;
  opp: string;
  points: number;
  expected: number;
  floor: number;
  ceiling: number;
  injury: string | null;
  url: string;
  ownerId: string | null;
};

// "Kenneth Walker III" and "Kenneth Walker" are the same player across sources.
const key = (n: string) =>
  n
    .toLowerCase()
    .replace(/[.'’]/g, "")
    .replace(/\b(jr|sr|ii|iii|iv)\b/g, "")
    .replace(/\s+/g, " ")
    .trim();

const owners = (() => {
  const season = getModel().seasons.find((s) => s.year === muffed.season);
  const byRoster = new Map(season?.teams.map((t) => [String(t.rosterId), t.ownerId]) ?? []);
  const map = new Map<string, string>();
  for (const [rid, players] of Object.entries(muffed.rosters)) for (const p of players) map.set(key(p.name), byRoster.get(rid) ?? "");
  return map;
})();

export const projMeta = {
  asOf: data.asOf,
  rostersAsOf: muffed.asOf,
  season: data.season,
  week: data.week,
  scoring: data.scoring,
  model: data.model,
  completeness: data.completeness,
  unavailable: data.unavailable,
  attribution: data.attribution,
  links: data.links,
};

export const projections = (): { pos: string; rows: ProjRow[] }[] =>
  Object.entries(data.positions).map(([pos, rows]) => ({
    pos,
    rows: (rows as (string | number | null)[][]).map(([rank, name, team, opp, points, expected, floor, ceiling, injury, slug]) => ({
      rank: rank as number,
      name: name as string,
      team: team as string,
      opp: opp as string,
      points: points as number,
      expected: expected as number,
      floor: floor as number,
      ceiling: ceiling as number,
      injury: injury as string | null,
      url: `https://smartdraftboard.com/players/nfl/${slug}`,
      ownerId: owners.get(key(name as string)) || null,
    })),
  }));
