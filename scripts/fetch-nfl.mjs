// Downloads free public NFL data and boils it down to data/nfl.json.
//   nflverse (player weekly stats, snap counts, injuries), the DynastyProcess player-ID table,
//   and Fantasy Football Calculator ADP (free, attribution requested).
// Usage: node scripts/fetch-nfl.mjs [--fresh]   (--fresh re-downloads everything)
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { writeDataFile } from "./data-file.mjs";

const SEASON = 2026;
const ADP_YEARS = [2022, 2023, 2024, 2025, 2026];
const root = path.resolve(import.meta.dirname, "..");
const dir = path.join(root, "data", "nfl");
fs.mkdirSync(dir, { recursive: true });
const fresh = process.argv.includes("--fresh");
const NV = "https://github.com/nflverse/nflverse-data/releases/download";

function download(url, name) {
  const dest = path.join(dir, name);
  if (!fresh && fs.existsSync(dest) && fs.statSync(dest).size > 0) return dest;
  console.log("downloading", name);
  // curl is used because it honours the proxy settings of restricted environments.
  execFileSync("curl", ["-fsSL", "--retry", "4", "--retry-delay", "3", "--retry-all-errors", "-m", "900", "-o", dest + ".tmp", url], { stdio: "inherit" });
  fs.renameSync(dest + ".tmp", dest);
  return dest;
}

// Small CSV parser that understands quoted fields.
function parseCsv(text) {
  const rows = [];
  let row = [], field = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; } else q = false;
      } else field += c;
    } else if (c === '"') q = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n") { row.push(field); rows.push(row); row = []; field = ""; }
    else if (c !== "\r") field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  const head = rows.shift();
  return rows.filter((r) => r.length === head.length).map((r) => Object.fromEntries(head.map((h, i) => [h, r[i]])));
}
const num = (v) => (v === "" || v === "NA" || v == null ? 0 : Number(v) || 0);
const readCsv = (file) => parseCsv(fs.readFileSync(file, "utf8"));

// 1. ID map: Sleeper id <-> gsis id (nflverse) <-> pfr id (snap counts)
const ids = readCsv(download("https://raw.githubusercontent.com/dynastyprocess/data/master/files/db_playerids.csv", "db_playerids.csv"));
const sleeperToGsis = {};
const pfrToGsis = {};
for (const r of ids) {
  if (r.gsis_id && r.gsis_id !== "NA") {
    if (r.sleeper_id && r.sleeper_id !== "NA") sleeperToGsis[r.sleeper_id] = r.gsis_id;
    if (r.pfr_id && r.pfr_id !== "NA") pfrToGsis[r.pfr_id] = r.gsis_id;
  }
}

// 2. Weekly player stats (regular season only, skill positions)
const stats = readCsv(download(`${NV}/stats_player/stats_player_week_${SEASON}.csv`, `stats_player_week_${SEASON}.csv`));
const players = {};
const weekly = {};
let throughWeek = 0;
for (const r of stats) {
  if (r.season_type !== "REG") continue;
  if (!["QB", "RB", "WR", "TE"].includes(r.position)) continue;
  const g = r.player_id;
  const w = Number(r.week);
  throughWeek = Math.max(throughWeek, w);
  players[g] = { name: r.player_display_name, pos: r.position, team: r.team };
  (weekly[g] ??= []).push({
    w,
    team: r.team,
    opp: r.opponent_team,
    tgt: num(r.targets),
    car: num(r.carries),
    att: num(r.attempts),
    rec: num(r.receptions),
    pts: num(r.fantasy_points_ppr),
    tgtShare: num(r.target_share),
    airShare: num(r.air_yards_share),
    recYd: num(r.receiving_yards),
    rushYd: num(r.rushing_yards),
    passYd: num(r.passing_yards),
    td: num(r.rushing_tds) + num(r.receiving_tds),
    pTd: num(r.passing_tds),
  });
}

// 3. Snap counts (offense share), keyed to gsis through the pfr id
const snaps = {};
const snapFile = download(`${NV}/snap_counts/snap_counts_${SEASON}.csv`, `snap_counts_${SEASON}.csv`);
for (const r of readCsv(snapFile)) {
  if (r.game_type !== "REG") continue;
  const g = pfrToGsis[r.pfr_player_id];
  if (!g || !players[g]) continue;
  (snaps[g] ??= {})[Number(r.week)] = num(r.offense_pct); // fraction of offensive snaps (0 to 1)
}

// 4. Latest injury report line per player
const injuries = {};
for (const r of readCsv(download(`${NV}/injuries/injuries_${SEASON}.csv`, `injuries_${SEASON}.csv`))) {
  if (r.game_type && r.game_type !== "REG") continue;
  const g = r.gsis_id;
  const w = Number(r.week);
  if (!g || (injuries[g] && injuries[g].week > w)) continue;
  injuries[g] = { week: w, status: r.report_status === "NA" ? "" : r.report_status, injury: r.report_primary_injury === "NA" ? "" : r.report_primary_injury };
}

// 5. ADP from Fantasy Football Calculator (PPR, 12 teams)
const adp = {};
const adpMeta = {};
for (const y of ADP_YEARS) {
  const dest = path.join(dir, `adp_${y}.json`);
  if (fresh || !fs.existsSync(dest)) {
    console.log("downloading ADP", y);
    execFileSync("curl", ["-fsSL", "--retry", "3", "-m", "120", "-o", dest, `https://fantasyfootballcalculator.com/api/v1/adp/ppr?teams=12&year=${y}`], { stdio: "inherit" });
  }
  const j = JSON.parse(fs.readFileSync(dest, "utf8"));
  adpMeta[y] = j.meta?.total_drafts ?? 0;
  adp[y] = (j.players ?? []).map((p) => ({ name: p.name, pos: p.position, team: p.team, adp: p.adp, high: p.high, low: p.low, stdev: p.stdev, drafts: p.times_drafted }));
}

const keep = new Set(Object.keys(players));
const idmap = Object.fromEntries(Object.entries(sleeperToGsis).filter(([, g]) => keep.has(g)));
const result = writeDataFile(path.join(root, "data", "nfl.json"), { season: SEASON, throughWeek, players, weekly, snaps, injuries, idmap, adp, adpMeta });
console.log(`data/nfl.json ${result}: ${Object.keys(players).length} players, through week ${throughWeek}, ADP years ${ADP_YEARS.join(",")}`);
