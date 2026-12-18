// Moves the alerts and the data fetch to next season's Sleeper league.
// Usage: node scripts/new-season.mjs <new league id> [--write] [--through 2026:14]
//   Without --write it only prints what it would change. It never runs SQL, deploys or pushes: after --write,
//   review supabase/rollover.sql, run it on the alerts database, deploy the function, then run `npm run fetch-data`.
//   --through SEASON:WEEK  last week to count for the all-time records (default: everything the data has, minus an unfinished week).
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = path.resolve(import.meta.dirname, "..");
const r2 = (n) => Math.round(n * 100) / 100;

/** The all-time marks the alerts compare a finished week against: highest score, lowest score above zero, biggest margin of victory. Real two-team matchups only. */
export function computeRecords(snapshot, through) {
  const rec = { high: null, low: null, margin: null };
  const seasons = [...snapshot.seasons].sort((a, b) => Number(a.league.season) - Number(b.league.season));
  for (const s of seasons) {
    const season = String(s.league.season);
    if (through && Number(season) > Number(through.season)) continue;
    const nameOf = new Map();
    const userName = new Map(s.users.map((u) => [u.user_id, u.display_name]));
    for (const r of s.rosters) nameOf.set(r.roster_id, userName.get(r.owner_id) ?? `Team ${r.roster_id}`);
    const weeks = Object.keys(s.matchups).map(Number).sort((a, b) => a - b);
    for (const week of weeks) {
      if (through && season === String(through.season) && week > through.week) continue;
      const byId = new Map();
      for (const m of s.matchups[week]) {
        if (m.matchup_id === null || m.matchup_id === undefined) continue;
        byId.set(m.matchup_id, [...(byId.get(m.matchup_id) ?? []), m]);
      }
      for (const pair of byId.values()) {
        if (pair.length !== 2 || !pair.every((m) => m.points > 0)) continue; // a week nobody played yet, or a median game
        for (const m of pair) {
          const mark = { points: r2(m.points), name: nameOf.get(m.roster_id), season, week };
          if (!rec.high || m.points > rec.high.points) rec.high = mark;
          if (!rec.low || m.points < rec.low.points) rec.low = mark;
        }
        const [w, l] = pair[0].points >= pair[1].points ? pair : [pair[1], pair[0]];
        const gap = r2(w.points - l.points);
        if (!rec.margin || gap > rec.margin.points) rec.margin = { points: gap, name: nameOf.get(w.roster_id), other: nameOf.get(l.roster_id), season, week };
      }
    }
  }
  return rec;
}

/** Swaps the digits of `const NAME = "..."` and, if given, the season in the comment after it. Throws if the line is not there exactly once. */
export function swapLeagueId(src, constName, newId, season) {
  const re = new RegExp(`(const ${constName} = ")\\d+(";)`, "g");
  if ((src.match(re) ?? []).length !== 1) throw new Error(`could not find exactly one "const ${constName} = ..." line`);
  let out = src.replace(re, `$1${newId}$2`);
  if (season) out = out.replace(/(the )\d{4}( Sleeper league)/, `$1${season}$2`);
  return out;
}

const sqlText = (s) => `'${String(s).replaceAll("'", "''")}'`;

/** What to run on the alerts database for a new league: forget the old league's saved state and reseed the records. */
export function rolloverSql(records, label) {
  return `-- Alerts rollover to ${label}. Review, then run on the alerts database (the "plainfield-alerts" Supabase project).
-- Run it, then deploy the function. The first check after that marks everything already true in the new league as sent without sending it.
delete from alerts.state where key in ('meta', 'pts', 'watch', 'swing', 'injury', 'liveInj', 'recapWeek', 'baseline', 'site');
insert into alerts.state (key, value) values ('records', ${sqlText(JSON.stringify(records))}::jsonb)
on conflict (key) do update set value = excluded.value, updated_at = now();
`;
}

function fetchLeague(id) {
  const out = execFileSync("curl", ["-sS", "-m", "30", "-w", "\n%{http_code}", `https://api.sleeper.app/v1/league/${id}`]).toString();
  const i = out.lastIndexOf("\n");
  if (out.slice(i + 1).trim() !== "200") throw new Error(`Sleeper answered ${out.slice(i + 1).trim()} for league ${id}`);
  return JSON.parse(out.slice(0, i));
}

function main() {
  const args = process.argv.slice(2);
  const newId = args.find((a) => /^\d{10,24}$/.test(a));
  const write = args.includes("--write");
  const t = args[args.indexOf("--through") + 1];
  const through = args.includes("--through") && /^\d{4}:\d{1,2}$/.test(t) ? { season: t.split(":")[0], week: Number(t.split(":")[1]) } : null;
  if (!newId || (args.includes("--through") && !through)) {
    console.error("Usage: node scripts/new-season.mjs <new league id> [--write] [--through 2026:14]");
    process.exit(1);
  }

  const snapshot = JSON.parse(fs.readFileSync(path.join(root, "data/snapshot.json"), "utf8"));
  const latest = Math.max(...snapshot.seasons.map((s) => Number(s.league.season)));
  const fnPath = path.join(root, "supabase/functions/alerts/index.ts");
  const fetchPath = path.join(root, "scripts/fetch-sleeper.mjs");
  const fn = fs.readFileSync(fnPath, "utf8");
  const current = fn.match(/const LEAGUE_ID = "(\d+)"/)?.[1];

  const league = fetchLeague(newId);
  if (league.sport !== "nfl") throw new Error(`league ${newId} is a ${league.sport} league, not NFL`);
  if (newId === current) throw new Error("that is already the league the alerts use");
  if (Number(league.season) <= latest) throw new Error(`league ${newId} is the ${league.season} season; the data already has ${latest}`);
  if (league.previous_league_id !== current) console.warn(`Note: its previous_league_id is ${league.previous_league_id}, not the current ${current}. Check you have the right league.`);

  const stateWeek = snapshot.state?.season_type === "off" ? 99 : Number(snapshot.state?.week ?? 99) - 1;
  const upTo = through ?? { season: String(latest), week: stateWeek };
  const records = computeRecords(snapshot, upTo);
  const sql = rolloverSql(records, `${league.name} (${league.season}), league ${newId}`);

  console.log(`New league: ${league.name} (${league.season}, status ${league.status}), id ${newId}`);
  console.log(`Records counted through ${upTo.season} week ${upTo.week}:`);
  console.log(JSON.stringify(records, null, 2));
  console.log("\nWould change:\n  supabase/functions/alerts/index.ts  LEAGUE_ID\n  scripts/fetch-sleeper.mjs  CURRENT_LEAGUE_ID\n  supabase/rollover.sql  (new)");
  if (!write) return console.log("\nDry run. Add --write to make these changes.");

  fs.writeFileSync(fnPath, swapLeagueId(fn, "LEAGUE_ID", newId, league.season));
  fs.writeFileSync(fetchPath, swapLeagueId(fs.readFileSync(fetchPath, "utf8"), "CURRENT_LEAGUE_ID", newId));
  fs.writeFileSync(path.join(root, "supabase/rollover.sql"), sql);
  console.log("\nWritten. Next, with the owner's yes for each: run supabase/rollover.sql, deploy the alerts function, then `npm run fetch-data`.");
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    main();
  } catch (e) {
    console.error(`Stopped: ${e instanceof Error ? e.message : e}`);
    process.exit(1);
  }
}
