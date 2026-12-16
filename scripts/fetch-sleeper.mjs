// Pulls the full Plainfield Fantasy history from Sleeper's public API into data/snapshot.json.
// Usage: node scripts/fetch-sleeper.mjs [--fresh]   (--fresh re-pulls the newest season)
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const CURRENT_LEAGUE_ID = "1387654482015293440";
const BASE = "https://api.sleeper.app/v1";
const MAX_WEEKS = 18;
const SPACING_MS = 700;
const root = path.resolve(import.meta.dirname, "..");
const dataDir = path.join(root, "data");
const cacheDir = path.join(dataDir, ".cache");
fs.mkdirSync(cacheDir, { recursive: true });
const fresh = process.argv.includes("--fresh");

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
    const status = execFileSync("curl", ["-sS", "-m", "180", "-o", tmp, "-w", "%{http_code}", BASE + p]).toString().trim();
    if (status === "429") {
      await sleep(5000 * (attempt + 1));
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
fs.writeFileSync(
  path.join(dataDir, "snapshot.json"),
  JSON.stringify({ generatedAt: new Date().toISOString(), state, seasons, players }),
);
console.log(`wrote data/snapshot.json — ${seasons.length} seasons, ${Object.keys(players).length} players`);
