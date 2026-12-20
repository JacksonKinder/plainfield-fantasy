// Pulls the full Plainfield Fantasy history from Sleeper's public API into data/snapshot.json.
// Usage: node scripts/fetch-sleeper.mjs [--fresh] [--all]
//   --fresh re-pulls the newest season. Finished seasons are copied from the saved snapshot instead of downloaded
//   again (they never change); --all downloads them too, for when the shape of a saved season changes.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { writeDataFile } from "./data-file.mjs";
import { isGameWindow } from "../lib/game-window.ts";

const CURRENT_LEAGUE_ID = "1387654482015293440";
const BASE = "https://api.sleeper.app/v1";
const MAX_WEEKS = 18;
const SPACING_MS = 250; // about 240 calls a minute at most; Sleeper asks for under 1000
const root = path.resolve(import.meta.dirname, "..");
const dataDir = path.join(root, "data");
const cacheDir = path.join(dataDir, ".cache");
const snapshotFile = path.join(dataDir, "snapshot.json");
fs.mkdirSync(cacheDir, { recursive: true });
const fresh = process.argv.includes("--fresh");

const saved = new Map();
if (!process.argv.includes("--all")) {
  try {
    for (const s of JSON.parse(fs.readFileSync(snapshotFile, "utf8")).seasons ?? []) if (s.league?.league_id) saved.set(s.league.league_id, s);
  } catch {
    // no saved snapshot yet: download everything
  }
}

let last = 0;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(p, { bypass = false } = {}) {
  const file = path.join(cacheDir, p.replace(/[^a-z0-9]+/gi, "_") + ".json");
  if (!bypass && fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, "utf8"));
  for (let attempt = 0; attempt < 6; attempt++) {
    const wait = Math.max(0, last + SPACING_MS - Date.now());
    await sleep(wait);
    last = Date.now();
    // curl is used because it honours the proxy settings of restricted environments.
    const tmp = file + ".tmp";
    let status;
    try {
      status = execFileSync("curl", ["-sS", "-m", "60", "-o", tmp, "-w", "%{http_code}", BASE + p]).toString().trim();
    } catch {
      status = "no answer"; // network error or timeout: worth another try
    }
    if (status === "429" || status === "no answer" || status.startsWith("5")) {
      await sleep((status === "429" ? 5000 : 2000) * (attempt + 1));
      continue;
    }
    if (status !== "200") throw new Error(`${status} ${p}`);
    const json = JSON.parse(fs.readFileSync(tmp, "utf8"));
    fs.unlinkSync(tmp);
    fs.writeFileSync(file, JSON.stringify(json));
    return json;
  }
  throw new Error(`gave up on ${p}`);
}

const seasons = [];
let id = CURRENT_LEAGUE_ID;
while (id && id !== "0") {
  const kept = id === CURRENT_LEAGUE_ID ? undefined : saved.get(id);
  if (kept?.league?.status === "complete") {
    console.log(`season ${kept.league.season} (${id}) kept from the saved snapshot`);
    seasons.push(kept);
    id = kept.league.previous_league_id;
    continue;
  }
  const bypass = fresh && id === CURRENT_LEAGUE_ID;
  const league = await get(`/league/${id}`, { bypass });
  console.log(`season ${league.season} (${id})`);
  const [users, rosters, winners, losers] = await Promise.all([
    get(`/league/${id}/users`, { bypass }),
    get(`/league/${id}/rosters`, { bypass }),
    get(`/league/${id}/winners_bracket`, { bypass }),
    get(`/league/${id}/losers_bracket`, { bypass }),
  ]);
  const matchups = {};
  const transactions = {};
  for (let w = 1; w <= MAX_WEEKS; w++) {
    const m = await get(`/league/${id}/matchups/${w}`, { bypass });
    if (Array.isArray(m) && m.length && m.some((x) => x.points > 0 || x.players?.length)) matchups[w] = m;
    const t = await get(`/league/${id}/transactions/${w}`, { bypass });
    if (Array.isArray(t) && t.length) transactions[w] = t;
  }
  const drafts = await get(`/league/${id}/drafts`, { bypass });
  const draftPicks = [];
  for (const d of drafts) {
    const picks = await get(`/draft/${d.draft_id}/picks`, { bypass });
    draftPicks.push({ draft: d, picks });
  }
  seasons.push({ league, users, rosters, winners, losers, matchups, transactions, drafts: draftPicks });
  id = league.previous_league_id;
}
seasons.sort((a, b) => Number(a.league.season) - Number(b.league.season));

// Player lookup, trimmed to only the players that appear in our data.
const used = new Set();
for (const s of seasons) {
  for (const ms of Object.values(s.matchups)) for (const m of ms) (m.players || []).forEach((p) => used.add(p));
  for (const ts of Object.values(s.transactions))
    for (const t of ts) {
      Object.keys(t.adds || {}).forEach((p) => used.add(p));
      Object.keys(t.drops || {}).forEach((p) => used.add(p));
    }
  for (const d of s.drafts) d.picks.forEach((p) => used.add(String(p.player_id)));
}
const allPlayers = await get(`/players/nfl`, { bypass: false });
const players = {};
for (const pid of used) {
  const p = allPlayers[pid];
  if (p)
    players[pid] = {
      name: p.full_name || `${p.first_name ?? ""} ${p.last_name ?? ""}`.trim() || pid,
      pos: p.position ?? "?",
      team: p.team ?? "FA",
    };
}

const state = await get(`/state/nfl`, { bypass: true });
// The site calls its data stale after 90 minutes in a game window and 30 hours otherwise, so an unchanged
// snapshot gets a new timestamp (and a deploy) before that, and not on every run.
const now = new Date();
const result = writeDataFile(snapshotFile, { state, seasons, players }, { now, renewAfterMs: (isGameWindow(now) ? 60 : 20 * 60) * 60_000 });
console.log(`data/snapshot.json ${result} — ${seasons.length} seasons, ${Object.keys(players).length} players`);
