import fs from "node:fs";
import path from "node:path";

export type WatchPlayer = { id: string; name: string; pos: string; team: string };

const POSITIONS = new Set(["QB", "RB", "WR", "TE", "K", "DEF"]);
let cache: WatchPlayer[] | null = null;

/** Players the watch list picker offers: current NFL players who have been on a league roster (from the data snapshot, so free agents who never were are not listed). */
export function watchPlayers(): WatchPlayer[] {
  if (cache) return cache;
  const raw = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data/snapshot.json"), "utf8"));
  const players: Record<string, { name: string; pos: string; team: string }> = raw.players;
  cache = Object.entries(players)
    .filter(([, p]) => POSITIONS.has(p.pos) && p.team && p.team !== "FA")
    .map(([id, p]) => ({ id, name: p.name, pos: p.pos, team: p.team }))
    .sort((a, b) => a.name.localeCompare(b.name));
  return cache;
}
