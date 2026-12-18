// Sanity checks on the saved league data. The refresh job runs this before it commits, so a bad download
// (a blank answer, a half-finished fetch) is thrown away and the last good data stays live.
// Run by hand: node scripts/validate-data.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** Returns a list of problems. An empty list means the data looks right. `previous` (the last committed snapshot) is optional. */
export function validateSnapshot(raw, previous) {
  const bad = [];
  if (!raw || typeof raw !== "object") return ["snapshot is not an object"];
  if (!Number.isFinite(Date.parse(raw.generatedAt))) bad.push("generatedAt is missing or not a date");
  if (!Array.isArray(raw.seasons) || !raw.seasons.length) return [...bad, "no seasons"];
  if (previous?.seasons && raw.seasons.length < previous.seasons.length) bad.push(`seasons went from ${previous.seasons.length} to ${raw.seasons.length}`);
  if (!raw.players || !Object.keys(raw.players).length) bad.push("player table is empty");
  for (const s of raw.seasons) {
    const y = s?.league?.season;
    if (!y) {
      bad.push("a season has no league record");
      continue;
    }
    const want = Number(s.league.total_rosters) || 0;
    if (!Array.isArray(s.rosters) || !s.rosters.length) bad.push(`${y}: no rosters`);
    else if (want && s.rosters.length !== want) bad.push(`${y}: ${s.rosters.length} rosters, league says ${want}`);
    if (!Array.isArray(s.users) || !s.users.length) bad.push(`${y}: no users`);
    for (const [week, rows] of Object.entries(s.matchups ?? {})) {
      if (!Array.isArray(rows)) {
        bad.push(`${y} week ${week}: matchups are not a list`);
        continue;
      }
      for (const r of rows) {
        const p = r?.points;
        if (p != null && (!Number.isFinite(p) || p < -50 || p > 500)) bad.push(`${y} week ${week}: roster ${r.roster_id} has ${p} points`);
      }
    }
  }
  return bad;
}

export function validateNfl(raw) {
  return raw && typeof raw === "object" && Object.keys(raw).length ? [] : ["nfl.json is empty"];
}

function main() {
  const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
  const read = (f) => JSON.parse(fs.readFileSync(path.join(root, f), "utf8"));
  let previous;
  try {
    previous = JSON.parse(process.env.PREVIOUS_SNAPSHOT ? fs.readFileSync(process.env.PREVIOUS_SNAPSHOT, "utf8") : "null");
  } catch {
    previous = undefined;
  }
  const problems = [];
  try {
    problems.push(...validateSnapshot(read("data/snapshot.json"), previous ?? undefined));
  } catch (e) {
    problems.push(`snapshot.json could not be read: ${e.message}`);
  }
  try {
    problems.push(...validateNfl(read("data/nfl.json")));
  } catch (e) {
    problems.push(`nfl.json could not be read: ${e.message}`);
  }
  if (problems.length) {
    console.error("Data check failed:\n- " + problems.join("\n- "));
    process.exit(1);
  }
  console.log("Data check passed.");
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
