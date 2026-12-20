// Boils nflverse play-by-play down to the biggest offensive plays, for the Big play replays page (data/bigplays.json).
// Usage: node scripts/fetch-bigplays.mjs [--fresh] [--seasons 2022,2023]   (--fresh re-downloads the files)
// Source: nflverse play_by_play_<season>.csv.gz (free). Player tracking is not public, so the page draws a schematic from these rows.
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { writeDataFile } from "./data-file.mjs";

const root = path.resolve(import.meta.dirname, "..");
const cacheDir = path.join(root, "data", ".cache");
const BASE = "https://github.com/nflverse/nflverse-data/releases/download/pbp";
/** A pass or run of at least this many yards, or a touchdown of at least TD_MIN, is a big play. */
export const BIG_MIN = 40;
export const TD_MIN = 25;

const KEEP = [
  "game_id", "play_id", "season", "week", "season_type", "game_date", "posteam", "defteam", "home_team", "away_team", "qtr", "time", "down", "ydstogo",
  "yardline_100", "yards_gained", "play_type", "desc", "touchdown", "pass_touchdown", "rush_touchdown", "pass_length", "pass_location", "run_location", "run_gap",
  "air_yards", "yards_after_catch", "complete_pass", "passer_player_id", "passer_player_name", "receiver_player_id", "receiver_player_name", "rusher_player_id",
  "rusher_player_name", "shotgun", "posteam_score", "defteam_score", "no_huddle", "fumble_lost", "two_point_attempt",
];

/** Small CSV parser that understands quoted fields. Yields rows as arrays. */
export function parseCsv(text) {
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
  return rows;
}

const num = (v) => (v === "" || v === "NA" || v === undefined ? null : Number(v));
const str = (v) => (v === "" || v === "NA" || v === undefined ? null : v);

/** Turns one play-by-play row (as an object of strings) into a compact play, or null when it is not a big offensive play. */
export function toPlay(r) {
  if (r.two_point_attempt === "1" || (r.play_type !== "pass" && r.play_type !== "run")) return null;
  const yards = num(r.yards_gained);
  if (yards === null) return null;
  const td = r.touchdown === "1";
  if (!(yards >= BIG_MIN || (td && yards >= TD_MIN))) return null;
  const pass = r.play_type === "pass";
  const complete = r.complete_pass === "1";
  if (pass && !complete) return null;
  return {
    id: `${r.game_id}:${r.play_id}`,
    season: Number(r.season), week: Number(r.week), post: r.season_type === "POST", date: str(r.game_date),
    off: r.posteam, def: r.defteam, home: r.home_team, away: r.away_team,
    qtr: num(r.qtr), time: str(r.time), down: num(r.down), togo: num(r.ydstogo), yl: num(r.yardline_100),
    type: pass ? "pass" : "run", yards, td, fumbleLost: r.fumble_lost === "1",
    passLen: str(r.pass_length), passLoc: str(r.pass_location), runLoc: str(r.run_location), runGap: str(r.run_gap),
    air: num(r.air_yards), yac: num(r.yards_after_catch), shotgun: r.shotgun === "1",
    qb: pass ? { id: str(r.passer_player_id), name: str(r.passer_player_name) } : null,
    target: pass ? { id: str(r.receiver_player_id), name: str(r.receiver_player_name) } : { id: str(r.rusher_player_id), name: str(r.rusher_player_name) },
    offScore: num(r.posteam_score), defScore: num(r.defteam_score),
    desc: str(r.desc),
  };
}

function download(season, fresh) {
  fs.mkdirSync(cacheDir, { recursive: true });
  const dest = path.join(cacheDir, `play_by_play_${season}.csv.gz`);
  if (!fresh && fs.existsSync(dest) && fs.statSync(dest).size > 0) return dest;
  console.log("downloading", season);
  // curl is used because it honours the proxy settings of restricted environments.
  execFileSync("curl", ["-fsSL", "--retry", "4", "--retry-delay", "3", "--retry-all-errors", "-m", "900", "-o", dest + ".tmp", `${BASE}/play_by_play_${season}.csv.gz`], { stdio: "inherit" });
  fs.renameSync(dest + ".tmp", dest);
  return dest;
}

function main() {
  const args = process.argv.slice(2);
  const fresh = args.includes("--fresh");
  const i = args.indexOf("--seasons");
  const seasons = i >= 0 ? args[i + 1].split(",").map(Number) : [2022, 2023, 2024, 2025, 2026];
  const plays = [];
  for (const s of seasons) {
    const rows = parseCsv(zlib.gunzipSync(fs.readFileSync(download(s, fresh))).toString("utf8"));
    const head = rows[0];
    const at = Object.fromEntries(KEEP.map((k) => [k, head.indexOf(k)]));
    const missing = KEEP.filter((k) => at[k] < 0);
    if (missing.length) throw new Error(`play-by-play ${s} is missing columns: ${missing.join(", ")}`);
    let n = 0;
    for (let r = 1; r < rows.length; r++) {
      if (rows[r].length < head.length - 5) continue;
      const play = toPlay(Object.fromEntries(KEEP.map((k) => [k, rows[r][at[k]]])));
      if (play) { plays.push(play); n++; }
    }
    console.log(`${s}: ${rows.length - 1} plays read, ${n} big plays kept`);
  }
  // Refreshing only some seasons keeps the plays already saved for the others.
  const file = path.join(root, "data", "bigplays.json");
  if (i >= 0 && fs.existsSync(file)) {
    const keep = JSON.parse(fs.readFileSync(file, "utf8")).plays.filter((p) => !seasons.includes(p.season));
    plays.push(...keep);
  }
  plays.sort((a, b) => b.yards - a.yards || a.season - b.season || a.week - b.week);
  const result = writeDataFile(file, { minYards: BIG_MIN, tdMin: TD_MIN, plays });
  console.log(`data/bigplays.json ${result} with ${plays.length} plays`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
