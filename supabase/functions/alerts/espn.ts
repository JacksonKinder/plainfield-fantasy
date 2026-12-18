// Game-day injury overlay from ESPN's public injury feed. Pure parsing and matching, no network, so it runs under `node --test`.
// ESPN's feed is undocumented and unlicensed for this use, so the sender only calls it when the owner turns it on
// (alerts.config key 'espn_injuries' = 'on'). It only ever adds news: Sleeper stays the source for everything else.
import type { Player } from "./logic.ts";

export const ESPN_INJURIES_URL = "https://site.api.espn.com/apis/site/v2/sports/football/nfl/injuries";

const TEAMS: Record<string, string> = {
  "Arizona Cardinals": "ARI", "Atlanta Falcons": "ATL", "Baltimore Ravens": "BAL", "Buffalo Bills": "BUF", "Carolina Panthers": "CAR", "Chicago Bears": "CHI",
  "Cincinnati Bengals": "CIN", "Cleveland Browns": "CLE", "Dallas Cowboys": "DAL", "Denver Broncos": "DEN", "Detroit Lions": "DET", "Green Bay Packers": "GB",
  "Houston Texans": "HOU", "Indianapolis Colts": "IND", "Jacksonville Jaguars": "JAX", "Kansas City Chiefs": "KC", "Las Vegas Raiders": "LV",
  "Los Angeles Chargers": "LAC", "Los Angeles Rams": "LAR", "Miami Dolphins": "MIA", "Minnesota Vikings": "MIN", "New England Patriots": "NE",
  "New Orleans Saints": "NO", "New York Giants": "NYG", "New York Jets": "NYJ", "Philadelphia Eagles": "PHI", "Pittsburgh Steelers": "PIT",
  "San Francisco 49ers": "SF", "Seattle Seahawks": "SEA", "Tampa Bay Buccaneers": "TB", "Tennessee Titans": "TEN", "Washington Commanders": "WAS",
};

// ESPN's wording to Sleeper's. "Active" is left out on purpose: the overlay only adds a problem, it never clears one.
const STATUS: Record<string, string> = { Out: "Out", Doubtful: "Doubtful", Questionable: "Questionable", "Injured Reserve": "IR", Suspension: "Sus" };

/** Names match across feeds once case, punctuation and suffixes (Jr., III) are gone. */
export const normName = (s: string) =>
  s
    .toLowerCase()
    .replace(/[.'’]/g, "")
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\b(jr|sr|ii|iii|iv|v)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/**
 * Player id -> status for the wanted players ESPN lists as hurt. A player is only matched on the same team and the same
 * normalized name, and a name shared by two wanted players on one team is dropped rather than guessed. Anything odd
 * in the feed gives an empty result, never an error.
 */
export function liveInjuries(report: unknown, players: Record<string, Player>, want: Iterable<string>): Record<string, string> {
  const index = new Map<string, string | null>();
  for (const id of want) {
    const p = players[id];
    if (!p || !p.t || p.p === "DEF") continue;
    const k = `${p.t}|${normName(p.n)}`;
    index.set(k, index.has(k) ? null : id);
  }
  const out: Record<string, string> = {};
  const teams = (report as { injuries?: unknown } | null)?.injuries;
  if (!Array.isArray(teams)) return out;
  for (const t of teams as { displayName?: unknown; injuries?: unknown }[]) {
    const abbr = typeof t?.displayName === "string" ? TEAMS[t.displayName] : undefined;
    if (!abbr || !Array.isArray(t.injuries)) continue;
    for (const i of t.injuries as { status?: unknown; athlete?: { displayName?: unknown } }[]) {
      const status = typeof i?.status === "string" ? STATUS[i.status] : undefined;
      const name = i?.athlete?.displayName;
      if (!status || typeof name !== "string") continue;
      const id = index.get(`${abbr}|${normName(name)}`);
      if (id) out[id] = status;
    }
  }
  return out;
}
