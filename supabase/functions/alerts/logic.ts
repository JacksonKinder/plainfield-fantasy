// Pure logic for league alerts: input checks, quiet hours, who gets what, and event detection from Sleeper data.
// No network, database or Deno APIs here, so the same file runs in the edge function and under `node --test`.

export const CATEGORIES = ["finals", "close", "moves", "lineup", "playoffs", "champion", "records", "recap", "points", "bigplay", "injury", "watch", "swing", "opponent"] as const;
export type Category = (typeof CATEGORIES)[number];

/** Most players one device can watch. */
export const MAX_WATCH = 25;
/** A watched player's gain has to reach this before it is worth a push (a short catch is under it). Smaller gains pile up until they do. */
export const WATCH_MIN = 1;

export type AlertEvent = {
  key: string; // unique; an event is sent at most once
  category: Category;
  audience: "league" | "owners" | "watchers"; // "owners": only the managers in `owners` get it (lineup reminders). "watchers": only devices with one of `players` on their watch list.
  owners: string[]; // managers this event is about
  players?: string[]; // player ids this event is about (watch list matching)
  title: string;
  body: string;
  url: string;
  perOwner?: Record<string, { title: string; body: string }>;
  urgency?: "normal" | "high";
  ttl?: number; // seconds the push service may hold it
  minor?: boolean; // league-wide news that is only worth a push to people who asked for everything, or whose own team it is about (waiver claims, recaps, close games)
  coveredBy?: Category; // the owner skips this one if they already get this category (a big play is also in their points update)
};

export type Sub = {
  id: number;
  endpoint: string;
  p256dh: string;
  auth: string;
  owner_id: string | null;
  categories: string[];
  mine_only: boolean;
  quiet_start: number | null;
  quiet_end: number | null;
  tz: string;
  watch?: string[]; // player ids this device watches
  league_level?: "big" | "all"; // "big": other teams' minor news is left out. Missing means "all".
  digest?: boolean; // send quiet-hour news as one summary when quiet hours end
  muted_until?: string | Date | null; // nothing is sent before this time
};

export type LeagueLevel = "big" | "all";

/* ---------- input checks ---------- */

// Only real browser push services. The sender POSTs to the endpoint, so anything else would let a caller aim it at other hosts.
const EXACT_HOSTS = new Set(["fcm.googleapis.com", "android.googleapis.com", "web.push.apple.com"]);
const HOST_SUFFIXES = [".push.apple.com", ".push.services.mozilla.com", ".notify.windows.com"];
const B64URL = /^[A-Za-z0-9_-]+={0,2}$/;

export function validEndpoint(s: unknown): s is string {
  if (typeof s !== "string" || s.length > 1024) return false;
  let u: URL;
  try {
    u = new URL(s);
  } catch {
    return false;
  }
  if (u.protocol !== "https:" || u.username || u.password || (u.port && u.port !== "443")) return false;
  const h = u.hostname.toLowerCase();
  return EXACT_HOSTS.has(h) || HOST_SUFFIXES.some((x) => h.endsWith(x));
}

export function validTz(s: unknown): s is string {
  if (typeof s !== "string" || s.length > 64 || !/^[A-Za-z_]+(\/[A-Za-z0-9_+-]+){0,2}$/.test(s)) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: s });
    return true;
  } catch {
    return false;
  }
}

export type SaveInput = {
  endpoint: string;
  p256dh: string;
  auth: string;
  ownerId: string | null;
  categories: Category[];
  mineOnly: boolean;
  quietStart: number | null;
  quietEnd: number | null;
  tz: string;
  watch: string[];
  leagueLevel: LeagueLevel;
  digest: boolean;
};

// Sleeper player ids are digits, or a team abbreviation for a defense.
const PLAYER_ID = /^[A-Za-z0-9]{1,12}$/;

const hour = (v: unknown) => (v === null || v === undefined ? null : Number.isInteger(v) && (v as number) >= 0 && (v as number) <= 23 ? (v as number) : undefined);

/** Checks a "save" request from the browser. Anything unexpected is refused rather than repaired. */
export function parseSave(body: unknown): { ok: true; value: SaveInput } | { ok: false; error: string } {
  if (!body || typeof body !== "object") return { ok: false, error: "bad request" };
  const b = body as Record<string, unknown>;
  const sub = b.subscription as Record<string, unknown> | undefined;
  const keys = sub?.keys as Record<string, unknown> | undefined;
  if (!sub || !validEndpoint(sub.endpoint)) return { ok: false, error: "unsupported push service" };
  const { p256dh, auth } = keys ?? {};
  if (typeof p256dh !== "string" || p256dh.length < 40 || p256dh.length > 200 || !B64URL.test(p256dh)) return { ok: false, error: "bad key" };
  if (typeof auth !== "string" || auth.length < 8 || auth.length > 64 || !B64URL.test(auth)) return { ok: false, error: "bad key" };
  const ownerId = b.ownerId === null || b.ownerId === undefined ? null : typeof b.ownerId === "string" && /^\d{1,24}$/.test(b.ownerId) ? b.ownerId : undefined;
  if (ownerId === undefined) return { ok: false, error: "bad team" };
  if (!Array.isArray(b.categories) || b.categories.length > CATEGORIES.length) return { ok: false, error: "bad categories" };
  if (!b.categories.every((c) => (CATEGORIES as readonly unknown[]).includes(c))) return { ok: false, error: "bad categories" };
  const categories = [...new Set(b.categories as Category[])];
  if (typeof b.mineOnly !== "boolean") return { ok: false, error: "bad request" };
  const qs = hour(b.quietStart);
  const qe = hour(b.quietEnd);
  if (qs === undefined || qe === undefined || (qs === null) !== (qe === null)) return { ok: false, error: "bad quiet hours" };
  if (!validTz(b.tz)) return { ok: false, error: "bad time zone" };
  // The watch list is optional so older pages that do not send one still save.
  if (b.watch !== undefined && (!Array.isArray(b.watch) || b.watch.length > MAX_WATCH || !b.watch.every((p) => typeof p === "string" && PLAYER_ID.test(p))))
    return { ok: false, error: "bad watch list" };
  const watch = [...new Set((b.watch ?? []) as string[])];
  // Both are optional so older pages that do not send them still save, with the old behavior.
  if (b.leagueLevel !== undefined && b.leagueLevel !== "big" && b.leagueLevel !== "all") return { ok: false, error: "bad league news setting" };
  if (b.digest !== undefined && typeof b.digest !== "boolean") return { ok: false, error: "bad summary setting" };
  return {
    ok: true,
    value: {
      endpoint: sub.endpoint as string, p256dh, auth, ownerId, categories, mineOnly: b.mineOnly, quietStart: qs, quietEnd: qe, tz: b.tz, watch,
      leagueLevel: (b.leagueLevel ?? "all") as LeagueLevel,
      digest: (b.digest ?? false) as boolean,
    },
  };
}

/** For remove, get and test: the endpoint plus its auth secret, which only that browser knows. */
export function parseKey(body: unknown): { endpoint: string; auth: string } | null {
  const b = (body ?? {}) as Record<string, unknown>;
  if (!validEndpoint(b.endpoint) || typeof b.auth !== "string" || !B64URL.test(b.auth) || b.auth.length > 64) return null;
  return { endpoint: b.endpoint, auth: b.auth };
}

/* ---------- quiet hours and recipients ---------- */

export function localHour(now: Date, tz: string): number {
  const h = new Intl.DateTimeFormat("en-US", { timeZone: tz, hour: "numeric", hourCycle: "h23" }).format(now);
  return Number(h) % 24;
}

/** Quiet from `start` up to (not including) `end`, in the person's own time zone. Wraps past midnight. */
export function inQuiet(now: Date, tz: string, start: number | null, end: number | null): boolean {
  if (start === null || end === null || start === end) return false;
  const h = localHour(now, tz);
  return start < end ? h >= start && h < end : h >= start || h < end;
}

/** The message one subscriber gets for an event, or null if they should not get it. Quiet hours are checked separately. */
export function messageFor(ev: AlertEvent, sub: Pick<Sub, "owner_id" | "categories" | "mine_only" | "watch" | "league_level">): { title: string; body: string; url: string } | null {
  if (!sub.categories.includes(ev.category)) return null;
  const mine = sub.owner_id !== null && ev.owners.includes(sub.owner_id);
  const watching = (sub.watch ?? []).some((p) => ev.players?.includes(p));
  if (ev.audience === "watchers") {
    // The watch list is the person's own choice, so "only my team" does not apply.
    if (!watching) return null;
    if (ev.coveredBy && mine && sub.categories.includes(ev.coveredBy)) return null;
    return { title: ev.title, body: ev.body, url: ev.url };
  }
  // A big play by a watched player reaches that person through the watch list instead.
  if (ev.category === "bigplay" && watching && sub.categories.includes("watch")) return null;
  if (ev.audience === "owners" && !mine) return null;
  if (sub.mine_only && !mine) return null;
  if (ev.minor && !mine && sub.league_level === "big") return null;
  if (ev.coveredBy && mine && sub.categories.includes(ev.coveredBy)) return null;
  const own = mine ? ev.perOwner?.[sub.owner_id as string] : undefined;
  return { title: own?.title ?? ev.title, body: own?.body ?? ev.body, url: ev.url };
}

/* ---------- mute and the quiet-hour summary ---------- */

export const isMuted = (sub: Pick<Sub, "muted_until">, now: Date) => !!sub.muted_until && new Date(sub.muted_until).getTime() > now.getTime();

/** Most events one device can have waiting for the end of quiet hours. */
export const DIGEST_MAX = 20;

/** News still worth reading in the morning. Anything that expires sooner (points, big plays, lead changes) is dropped during quiet hours instead. */
export const queueable = (ev: Pick<AlertEvent, "ttl">) => ev.ttl === undefined || ev.ttl >= 6 * 3600;

const clip = (s: string, n: number) => (s.length <= n ? s : `${s.slice(0, n - 1).trimEnd()}…`);

/** One push for everything that came in during quiet hours: the first few items, then a count of the rest. */
export function digestMessage(items: { title: string; body: string }[]): { title: string; body: string; url: string } {
  const n = items.length;
  const shown = items.slice(0, 3).map((i) => clip(`${i.title}: ${i.body}`, 110));
  const more = n > 3 ? [`and ${n - 3} more`] : [];
  return { title: `While you were away: ${n} update${n === 1 ? "" : "s"}`, body: [...shown, ...more].join("\n"), url: "/whats-new" };
}

/* ---------- retrying a failed push ---------- */

/** Tries per push. One retry catches most passing problems without holding up the every-minute check for long. */
export const PUSH_TRIES = 2;

/** Worth trying again at once: no answer (timeout, network), rate limited, or the push service failed.
 *  404 and 410 mean the device is gone, and other 4xx answers will not change on a retry. */
export const pushRetryable = (code: number | undefined) => code === undefined || code === 429 || code >= 500;

/** Wait before the next try: the push service's Retry-After (seconds) when it gives one, else 1 second; at most 3 seconds. */
export function pushRetryDelayMs(retryAfter: string | null | undefined): number {
  const s = Number(retryAfter);
  return Math.min(Number.isFinite(s) && s > 0 ? s * 1000 : 1000, 3000);
}

/* ---------- event detection ---------- */

export type Matchup = { roster_id: number; matchup_id: number | null; points: number; starters?: string[]; players_points?: Record<string, number> };
export type Tx = {
  transaction_id: string;
  type: string;
  status: string;
  roster_ids: number[];
  adds: Record<string, number> | null;
  drops: Record<string, number> | null;
  draft_picks?: { season: string; round: number; owner_id: number; previous_owner_id: number }[];
};
export type BracketGame = { m: number; r: number; p?: number; w: number | null; l: number | null };
export type NflGame = { week: number; date: string; home: string; away: string; status: string };
export type RosterRec = { roster_id: number; wins: number; losses: number; ties: number };
export type Player = { n: string; p: string; t: string | null; i: string | null }; // name, position, NFL team, injury status
export type Mark = { points: number; name: string; season: string; week: number };
export type Records = { high: Mark; low: Mark; margin: Mark & { other: string } };

export type LeagueData = {
  now: Date;
  season: string;
  week: number; // Sleeper's current week
  seasonType: string; // "pre", "regular", "post", "off"
  playoffStart: number;
  playoffTeams: number;
  hasMedian: boolean;
  owners: Record<number, string>; // roster id -> owner id
  names: Record<string, string>; // owner id -> display name
  rosters: RosterRec[];
  rosterPlayers: Record<number, string[]>; // roster id -> every player on it
  matchups: Matchup[]; // current week
  transactions: Tx[]; // current and previous leg
  bracket: BracketGame[];
  schedule: NflGame[]; // NFL games, this season
  players: Record<string, Player>;
  playersFreshToday: boolean; // player table (injuries) refreshed today, Eastern time
  siteLatestWeek: number | null; // newest week the website has built pages for
  watched?: string[]; // every player id on any device's watch list; watch alerts are only built for these
  liveInjury?: Record<string, string>; // player id -> status from a faster game-day source; wins over the player table until that table is refreshed
};

/** What the last run saw, so the next run can tell what changed. */
export type DetectState = {
  records?: Records;
  recapWeek?: number;
  pts?: { season: string; week: number; byRoster: Record<number, Record<string, number>>; sentAt?: Record<number, number> }; // each starter's points so far, and when each roster was last sent a points update (ms)
  injury?: Record<string, string>; // player id -> injury status ("" when healthy), for players on a roster or a watch list
  watch?: { season: string; week: number; pts: Record<string, number>; sentAt: Record<string, number> }; // watched players' points so far, and when each was last sent (ms)
  swing?: { season: string; week: number; byMatchup: Record<number, SwingState> }; // who led and who was favored in each matchup at the last look
};

/** `lead`: roster id ahead by at least LEAD_MIN (or the last leader while it is closer than that). `fav`: roster id with a clear edge in win chance. Times are when the last alert of each kind went out (ms). */
export type SwingState = { lead: number | null; fav: number | null; leadAt?: number; favAt?: number };

/** One update that adds this many points to one starter is a big play. The size depends on the position: a touchdown plus a long gain is about 10 for a skill player, but a quarterback's touchdown pass is only 4 points, a kicker's long field goal is 3 to 5, and a defense's pick-six is about 8. */
export const BIG_PLAY = 12; // for a player whose position is not known
export const BIG_PLAY_BY_POS: Record<string, number> = { QB: 12, RB: 10, WR: 10, TE: 10, K: 6, DEF: 8 };
export const bigPlayAt = (pos?: string) => (pos && BIG_PLAY_BY_POS[pos]) || BIG_PLAY;
/** An opponent's starter adding this many points in one update (a touchdown) is worth telling you about. */
export const OPP_MIN = 6;
/** A lead needs this many points to count as taken (so a back-and-forth inside it is not a lead change). */
export const LEAD_MIN = 2;
export const LEAD_GAP_MS = 5 * 60 * 1000;
export const ODDS_GAP_MS = 15 * 60 * 1000;

// Rough weekly points by position, used only for the win chance. It is a typical-week guess, not a projection.
const AVG_PTS: Record<string, number> = { QB: 18, RB: 11, WR: 10, TE: 7, K: 8, DEF: 7 };
const SD_PTS: Record<string, number> = { QB: 7, RB: 6, WR: 6.5, TE: 5, K: 3.5, DEF: 4.5 };
const LEFT = { pending: 1, live: 0.5, done: 0 }; // share of a game still to play; Sleeper gives no clock, so a live game counts as half

function erf(x: number) {
  const t = 1 / (1 + 0.3275911 * Math.abs(x));
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return x < 0 ? -y : y;
}

/** Rough chance that `a` beats `b`: today's score plus a typical-week guess for each starter whose game is not over, spread by how much is left. Not a projection. */
export function winProb(d: LeagueData, a: Matchup, b: Matchup): number {
  const side = (m: Matchup) => {
    let mean = m.points;
    let variance = 0;
    for (const pid of m.starters ?? []) {
      if (!pid || pid === "0") continue;
      const p = d.players[pid];
      const left = LEFT[gameState(d, p?.t ?? null)];
      mean += (AVG_PTS[p?.p ?? ""] ?? 8) * left;
      variance += (SD_PTS[p?.p ?? ""] ?? 5) ** 2 * left;
    }
    return { mean, variance };
  };
  const A = side(a);
  const B = side(b);
  const sd = Math.sqrt(A.variance + B.variance);
  if (sd === 0) return a.points > b.points ? 1 : a.points < b.points ? 0 : 0.5;
  return 0.5 * (1 + erf((A.mean - B.mean) / sd / Math.SQRT2));
}
/** A team gets at most one points update per this long. Changes in between are held and arrive together in the next one. A big play skips the wait. */
export const POINTS_GAP_MS = 3 * 60 * 1000;
const hashOf = (s: string) => {
  let x = 5381;
  for (let i = 0; i < s.length; i++) x = ((x * 33) ^ s.charCodeAt(i)) >>> 0;
  return x.toString(36);
};
/** Where an alert about a player's big play opens: the replay page, set to that player and week (it says so if the play-by-play has not posted yet). */
export const replayUrlFor = (pid: string, season: string, week: number) => `/big-plays?player=${encodeURIComponent(pid)}&season=${season}&week=${week}`;
const signed = (n: number) => `${n > 0 ? "+" : ""}${n.toFixed(1)}`;
const injuryLabel = (s: string) => ({ Out: "out", Doubtful: "doubtful", Questionable: "questionable", IR: "on IR", PUP: "on PUP", Sus: "suspended" } as Record<string, string>)[s] ?? s.toLowerCase();

const f1 = (n: number) => n.toFixed(1);
const etDate = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(d); // YYYY-MM-DD
const etMinutes = (d: Date) => {
  const [h, m] = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hour: "numeric", minute: "numeric", hourCycle: "h23" })
    .format(d)
    .split(":")
    .map(Number);
  return (h % 24) * 60 + m;
};
const list = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
const INJURED = new Set(["Out", "Doubtful", "IR", "PUP", "Sus"]);

export function pairs(ms: Matchup[]): [Matchup, Matchup][] {
  const by = new Map<number, Matchup[]>();
  for (const m of ms) if (m.matchup_id !== null && m.matchup_id !== undefined) by.set(m.matchup_id, [...(by.get(m.matchup_id) ?? []), m]);
  return [...by.values()].filter((p) => p.length === 2).map((p) => [p[0], p[1]] as [Matchup, Matchup]);
}

/** Status of the NFL game a player is in this week: "done" also covers a bye (no game), "live" anything under way. */
function gameState(d: LeagueData, team: string | null): "pending" | "live" | "done" {
  if (!team) return "done";
  const g = d.schedule.find((x) => x.week === d.week && (x.home === team || x.away === team));
  if (!g || g.status === "complete") return "done";
  return g.status === "pre_game" ? "pending" : "live";
}

export function detect(d: LeagueData, st: DetectState): { events: AlertEvent[]; state: DetectState } {
  const out: AlertEvent[] = [];
  const next: DetectState = { ...st };
  const name = (rid: number) => d.names[d.owners[rid]] ?? `Team ${rid}`;
  const pname = (pid: string) => d.players[pid]?.n ?? "a player";
  const y = d.season;
  const replayUrl = (pid: string) => replayUrlFor(pid, y, d.week);
  const inSeason = d.seasonType === "regular" || d.seasonType === "post";
  const weekGames = d.schedule.filter((g) => g.week === d.week);
  const weekDone = weekGames.length > 0 && weekGames.every((g) => g.status === "complete");
  const ps = pairs(d.matchups).filter(([a, b]) => a.points > 0 || b.points > 0);

  // Trades and waiver claims.
  for (const t of d.transactions) {
    if (t.status !== "complete" || (t.type !== "trade" && t.type !== "waiver")) continue;
    const gets = (rid: number) => [
      ...Object.entries(t.adds ?? {}).filter(([, to]) => to === rid).map(([pid]) => pname(pid)),
      ...(t.draft_picks ?? []).filter((p) => p.owner_id === rid).map((p) => `a ${p.season} round ${p.round} pick`),
    ];
    const owners = t.roster_ids.map((r) => d.owners[r]).filter(Boolean);
    if (t.type === "trade") {
      out.push({
        key: `tx:${t.transaction_id}`,
        category: "moves",
        audience: "league",
        owners,
        title: "Trade done",
        body: t.roster_ids.map((r) => `${name(r)} gets ${list(gets(r)) || "nothing"}.`).join(" "),
        url: `/transactions/${y}`,
      });
    } else {
      const r = t.roster_ids[0];
      const drops = Object.keys(t.drops ?? {}).map(pname);
      out.push({
        key: `tx:${t.transaction_id}`,
        category: "moves",
        audience: "league",
        owners,
        minor: true,
        title: "Waiver claim",
        body: `${name(r)} added ${list(gets(r)) || "a player"}${drops.length ? `, dropping ${list(drops)}` : ""}.`,
        url: `/transactions/${y}`,
      });
    }
  }

  // Champion crowned.
  const final = d.bracket.find((g) => g.p === 1 && g.w !== null && g.l !== null && d.owners[g.w] && d.owners[g.l]);
  if (final) {
    const w = d.owners[final.w as number];
    const l = d.owners[final.l as number];
    out.push({
      key: `champ:${y}`,
      category: "champion",
      audience: "league",
      owners: [w, l].filter(Boolean),
      title: `${name(final.w as number)} is the ${y} champion`,
      body: `${name(final.w as number)} beat ${name(final.l as number)} in the final.`,
      url: "/trophy-room",
      perOwner: {
        [w]: { title: `You won the ${y} title`, body: `You beat ${name(final.l as number)} in the final.` },
        [l]: { title: `${name(final.w as number)} is the ${y} champion`, body: "You lost in the final. Second place is still a podium." },
      },
    });
  }

  // Recap ready: the website has built pages for a newer week.
  if (d.siteLatestWeek !== null && d.siteLatestWeek > (st.recapWeek ?? 0)) {
    out.push({
      key: `recap:${y}:${d.siteLatestWeek}`,
      category: "recap",
      audience: "league",
      owners: [],
      minor: true,
      title: `Week ${d.siteLatestWeek} recap is up`,
      body: "Scores, awards and the gazette for the week are on the site.",
      url: `/recaps/${y}`,
    });
    next.recapWeek = d.siteLatestWeek;
  }

  // Lineup reminders, once per team per game day, after the morning injury refresh (11:40 Eastern).
  const today = etDate(d.now);
  const todaysGames = weekGames.filter((g) => g.date === today && g.status === "pre_game");
  if (inSeason && d.playersFreshToday && todaysGames.length && etMinutes(d.now) >= 11 * 60 + 40) {
    const playing = new Set(todaysGames.flatMap((g) => [g.home, g.away]));
    const hasGame = new Set(weekGames.flatMap((g) => [g.home, g.away]));
    for (const m of d.matchups) {
      if (m.matchup_id === null || m.matchup_id === undefined || !m.starters) continue;
      const owner = d.owners[m.roster_id];
      if (!owner) continue;
      const issues: string[] = [];
      const empty = m.starters.filter((p) => !p || p === "0").length;
      if (empty) issues.push(empty === 1 ? "You have an empty starting spot." : `You have ${empty} empty starting spots.`);
      for (const pid of m.starters) {
        const p = d.players[pid];
        if (!p || !pid || pid === "0") continue;
        const inj = d.liveInjury?.[pid] ?? p.i;
        if (p.t && playing.has(p.t) && inj && INJURED.has(inj)) issues.push(`${p.n} (${p.p}) is listed ${inj === "Sus" ? "suspended" : inj === "IR" ? "on IR" : inj.toLowerCase()} and plays today.`);
        if (p.t && !hasGame.has(p.t)) issues.push(`${p.n} (${p.p}) is on a bye this week.`);
        if (!p.t) issues.push(`${p.n} (${p.p}) is not on an NFL team.`);
      }
      if (!issues.length) continue;
      out.push({
        key: `lineup:${y}:${d.week}:${m.roster_id}:${today}`,
        category: "lineup",
        audience: "owners",
        owners: [owner],
        title: "Check your lineup",
        body: issues.join(" "),
        url: "/me",
        urgency: "high",
        ttl: 3 * 3600,
      });
    }
  }

  // Points scored by starters, and big plays. Compared with the last run, so the first run of a week only takes a baseline.
  if (inSeason && d.matchups.some((m) => m.starters?.length)) {
    const prev = st.pts && st.pts.season === y && st.pts.week === d.week ? st.pts.byRoster : null;
    const sentAt: Record<number, number> = st.pts && st.pts.season === y && st.pts.week === d.week ? { ...st.pts.sentAt } : {};
    const cur: Record<number, Record<string, number>> = {};
    for (const m of d.matchups) {
      if (m.matchup_id === null || m.matchup_id === undefined || !m.starters) continue;
      const mine: Record<string, number> = {};
      for (const pid of m.starters) if (pid && pid !== "0") mine[pid] = m.players_points?.[pid] ?? 0;
      cur[m.roster_id] = mine;
    }
    next.pts = { season: y, week: d.week, byRoster: cur, sentAt };
    // Once every NFL game is over, later changes are stat corrections, so they stay quiet.
    if (prev && !weekDone) {
      for (const m of d.matchups) {
        const before = prev[m.roster_id];
        const owner = d.owners[m.roster_id];
        if (!before || !owner || !cur[m.roster_id]) continue;
        // Only gains are news. A score going down is a stat correction, so it moves the baseline without an alert.
        const changes = Object.entries(cur[m.roster_id])
          .filter(([pid, v]) => pid in before && v - before[pid] >= 0.05)
          .map(([pid, v]) => ({ pid, delta: v - before[pid], total: v }))
          .sort((a, b) => b.delta - a.delta);
        if (!changes.length) continue;
        const isBigPlay = (c: { pid: string; delta: number }) => c.delta >= bigPlayAt(d.players[c.pid]?.p);
        // Too soon after this team's last update: keep the old baseline so the next update carries everything that happened since.
        const last = sentAt[m.roster_id];
        if (!changes.some(isBigPlay) && last !== undefined && d.now.getTime() - last < POINTS_GAP_MS) {
          cur[m.roster_id] = before;
          continue;
        }
        sentAt[m.roster_id] = d.now.getTime();
        const them = d.matchups.find((x) => x.roster_id !== m.roster_id && x.matchup_id === m.matchup_id);
        const shown = changes.slice(0, 4).map((c) => `${pname(c.pid)} ${signed(c.delta)} (${c.total.toFixed(1)})`);
        const more = changes.length > 4 ? ` and ${changes.length - 4} more` : "";
        const score = them ? (m.points === them.points ? ` Tied with ${name(them.roster_id)}, ${f1(m.points)} each.` : ` You ${m.points > them.points ? "lead" : "trail"} ${name(them.roster_id)}, ${f1(m.points)} to ${f1(them.points)}.`) : "";
        out.push({
          // Built from each changed player's new total, so the same update never sends twice and two different updates never share a key.
          key: `pts:${y}:${d.week}:${m.roster_id}:${hashOf(changes.map((c) => `${c.pid}=${c.total.toFixed(2)}`).join(","))}`,
          category: "points",
          audience: "owners",
          owners: [owner],
          title: "Your players scored",
          body: `${shown.join(", ")}${more}.${score}`,
          url: "/live",
          ttl: 600,
        });
        // Your opponent's touchdown-sized plays, told to the other manager in the matchup.
        const oppOwner = them ? d.owners[them.roster_id] : undefined;
        const scoring = changes.filter((c) => c.delta >= OPP_MIN);
        if (them && oppOwner && scoring.length) {
          const shownO = scoring.slice(0, 3).map((c) => `${pname(c.pid)}${d.players[c.pid] ? ` (${d.players[c.pid].p})` : ""} ${signed(c.delta)}`);
          const diff = them.points - m.points;
          out.push({
            key: `opp:${y}:${d.week}:${m.roster_id}:${hashOf(scoring.map((c) => `${c.pid}=${c.total.toFixed(2)}`).join(","))}`,
            category: "opponent",
            audience: "owners",
            owners: [oppOwner],
            title: `${name(m.roster_id)} scored`,
            body: `${list(shownO)}. ${diff === 0 ? `Tied, ${f1(m.points)} each.` : `You ${diff > 0 ? "lead" : "trail"} ${f1(them.points)} to ${f1(m.points)}.`}`,
            url: replayUrl(scoring[0].pid),
            ttl: 600,
            coveredBy: scoring.some(isBigPlay) ? "bigplay" : undefined,
          });
        }
        for (const c of changes.filter(isBigPlay)) {
          const p = d.players[c.pid];
          const what = `${pname(c.pid)}${p ? ` (${p.p})` : ""} just added ${f1(c.delta)} points, ${f1(c.total)} so far.`;
          out.push({
            key: `big:${y}:${d.week}:${c.pid}:${c.total.toFixed(2)}`,
            category: "bigplay",
            audience: "league",
            owners: [owner],
            title: "Big play",
            players: [c.pid],
            body: `${what.replace(" just added", ` on ${name(m.roster_id)}'s team just added`)}`,
            perOwner: { [owner]: { title: "Big play on your team", body: what } },
            url: replayUrl(c.pid),
            urgency: "high",
            ttl: 900,
            coveredBy: "points",
          });
        }
      }
    }
  }

  // Watch list points: any player a device watches who is on a league roster, starter or bench, on any team.
  // Built only for watched players, so a quiet league writes nothing. Gains under WATCH_MIN pile up until they count.
  const watched = [...new Set(d.watched ?? [])];
  if (!watched.length) delete next.watch; // nobody watches anyone: no baselines to keep
  if (inSeason && watched.length && d.matchups.length) {
    const prevW = st.watch && st.watch.season === y && st.watch.week === d.week ? st.watch : null;
    const sentW: Record<string, number> = {};
    const curW: Record<string, number> = {};
    const where: Record<string, { rid: number; starter: boolean }> = {};
    for (const m of d.matchups) {
      for (const pid of watched) {
        const v = m.players_points?.[pid];
        if (v === undefined) continue;
        curW[pid] = v;
        where[pid] = { rid: m.roster_id, starter: !!m.starters?.includes(pid) };
      }
    }
    for (const pid of Object.keys(curW)) if (prevW?.sentAt[pid] !== undefined) sentW[pid] = prevW.sentAt[pid];
    next.watch = { season: y, week: d.week, pts: curW, sentAt: sentW };
    if (prevW && !weekDone) {
      for (const pid of Object.keys(curW)) {
        const before = prevW.pts[pid];
        if (before === undefined) continue; // first look at this player this week: baseline only
        const delta = curW[pid] - before;
        if (delta < 0.05) continue; // no change, or a stat correction downward: the baseline moves quietly
        const isBig = delta >= bigPlayAt(d.players[pid]?.p);
        const last = sentW[pid];
        // Not enough yet, or too soon after the last one: keep the old baseline so the gain carries over.
        if (!isBig && (delta < WATCH_MIN || (last !== undefined && d.now.getTime() - last < POINTS_GAP_MS))) {
          curW[pid] = before;
          continue;
        }
        sentW[pid] = d.now.getTime();
        const p = d.players[pid];
        const w = where[pid];
        const owner = d.owners[w.rid];
        const who = `${p?.n ?? pname(pid)}${p ? ` (${p.p}${p.t ? `, ${p.t}` : ""})` : ""}`;
        out.push({
          key: `watch:${y}:${d.week}:${pid}:${curW[pid].toFixed(2)}`,
          category: "watch",
          audience: "watchers",
          owners: owner ? [owner] : [],
          players: [pid],
          title: `${isBig ? "Big play" : "Watch list"}: ${p?.n ?? pname(pid)}`,
          body: `${who} ${isBig ? "just added" : "added"} ${f1(delta)} points, ${f1(curW[pid])} so far, on ${name(w.rid)}'s team${w.starter ? "" : " (bench)"}.`,
          url: replayUrl(pid),
          urgency: isBig ? "high" : "normal",
          ttl: isBig ? 900 : 600,
          coveredBy: w.starter ? "points" : undefined,
        });
      }
    }
  }

  // Injury status changes for players on a roster. Sleeper's player table updates once a day, so this is a daily check.
  if (inSeason && d.rosterPlayers && Object.keys(d.players).length) {
    const now: Record<string, string> = {};
    const status = (pid: string) => d.liveInjury?.[pid] ?? d.players[pid].i ?? "";
    for (const pids of Object.values(d.rosterPlayers)) for (const pid of pids) if (d.players[pid]) now[pid] = status(pid);
    for (const pid of watched) if (d.players[pid]) now[pid] = status(pid); // watched players need not be on a roster
    if (st.injury) {
      const day = etDate(d.now);
      for (const pid of watched) {
        const p = d.players[pid];
        const was = st.injury[pid];
        if (!p || was === undefined || was === now[pid]) continue;
        const rid = Object.entries(d.rosterPlayers).find(([, pids]) => pids.includes(pid))?.[0];
        const owner = rid !== undefined ? d.owners[Number(rid)] : undefined;
        out.push({
          key: `winj:${pid}:${now[pid] || "healthy"}:${day}`,
          category: "watch",
          audience: "watchers",
          owners: owner ? [owner] : [],
          players: [pid],
          title: `Watch list: ${p.n}`,
          body: now[pid] ? `${p.n} (${p.p}) is now listed ${injuryLabel(now[pid])}.` : `${p.n} (${p.p}) is off the injury report.`,
          url: owner ? `/teams/${owner}` : "/alerts",
          ttl: 6 * 3600,
          coveredBy: "injury",
        });
      }
      for (const [rid, pids] of Object.entries(d.rosterPlayers)) {
        const owner = d.owners[Number(rid)];
        if (!owner) continue;
        for (const pid of pids) {
          const p = d.players[pid];
          const was = st.injury[pid];
          if (!p || was === undefined || was === now[pid]) continue;
          out.push({
            key: `inj:${pid}:${now[pid] || "healthy"}:${day}`,
            category: "injury",
            audience: "owners",
            owners: [owner],
            title: "Injury update",
            body: now[pid] ? `${p.n} (${p.p}) is now listed ${injuryLabel(now[pid])}.` : `${p.n} (${p.p}) is off the injury report.`,
            url: `/teams/${owner}`,
            ttl: 6 * 3600,
          });
        }
      }
    }
    next.injury = now;
  }

  if (!inSeason || !ps.length) return { events: out, state: next };

  // Close games late: every starter's game has started, at least one is still going, and it is within 10 points.
  if (!weekDone) {
    for (const [a, b] of ps) {
      const starters = [...(a.starters ?? []), ...(b.starters ?? [])].filter((p) => p && p !== "0");
      const states = starters.map((p) => gameState(d, d.players[p]?.t ?? null));
      const margin = Math.abs(a.points - b.points);
      if (!states.includes("pending") && states.includes("live") && margin <= 10) {
        const [hi, lo] = a.points >= b.points ? [a, b] : [b, a];
        out.push({
          key: `close:${y}:${d.week}:${a.matchup_id}`,
          category: "close",
          audience: "league",
          owners: [d.owners[a.roster_id], d.owners[b.roster_id]].filter(Boolean),
          minor: true,
          title: "Close game, late",
          body: `${name(hi.roster_id)} leads ${name(lo.roster_id)}, ${f1(hi.points)} to ${f1(lo.points)}, with the last games under way.`,
          url: "/live",
          urgency: "high",
          ttl: 1800,
        });
      }
    }
  }

  // Lead changes and win-chance swings, told only to the two managers in the matchup. The first look at a matchup only takes a baseline.
  // A lead has to be LEAD_MIN points to count, and each kind waits a while after its last alert, so a see-saw does not buzz you every minute.
  if (!weekDone) {
    const prevS = st.swing && st.swing.season === y && st.swing.week === d.week ? st.swing.byMatchup : {};
    const curS: Record<number, SwingState> = {};
    const nowMs = d.now.getTime();
    for (const [a, b] of ps) {
      const mid = a.matchup_id as number;
      const was = prevS[mid];
      const oa = d.owners[a.roster_id];
      const ob = d.owners[b.roster_id];
      const margin = a.points - b.points;
      let lead: number | null = Math.abs(margin) >= LEAD_MIN ? (margin > 0 ? a.roster_id : b.roster_id) : (was?.lead ?? null);
      const p = winProb(d, a, b); // chance that a wins
      let fav: number | null =
        p >= 0.7 ? a.roster_id : p <= 0.3 ? b.roster_id : was?.fav === a.roster_id && p >= 0.55 ? a.roster_id : was?.fav === b.roster_id && p <= 0.45 ? b.roster_id : null;
      let leadAt = was?.leadAt;
      let favAt = was?.favAt;
      let leadEvent = false;
      if (was && oa && ob) {
        const pts = (r: number) => (r === a.roster_id ? a.points : b.points);
        const other = (r: number) => (r === a.roster_id ? b : a);
        if (lead !== null && was.lead !== null && lead !== was.lead) {
          if (leadAt === undefined || nowMs - leadAt >= LEAD_GAP_MS) {
            const o = other(lead);
            const lo = d.owners[lead];
            const oo = d.owners[o.roster_id];
            out.push({
              key: `lead:${y}:${d.week}:${mid}:${lead}:${a.points.toFixed(1)}-${b.points.toFixed(1)}`,
              category: "swing",
              audience: "owners",
              owners: [oa, ob],
              title: `${name(lead)} took the lead`,
              body: `${name(lead)} leads ${name(o.roster_id)}, ${f1(pts(lead))} to ${f1(o.points)}.`,
              perOwner: {
                [lo]: { title: "You took the lead", body: `You lead ${name(o.roster_id)}, ${f1(pts(lead))} to ${f1(o.points)}.` },
                [oo]: { title: "You lost the lead", body: `${name(lead)} leads you, ${f1(pts(lead))} to ${f1(o.points)}.` },
              },
              url: "/live",
              urgency: "high",
              ttl: 600,
            });
            leadAt = nowMs;
            leadEvent = true;
          } else lead = was.lead; // too soon after the last one: look again next time
        }
        if (fav !== null && fav !== was.fav) {
          if (favAt !== undefined && nowMs - favAt < ODDS_GAP_MS) fav = was.fav;
          else if (!leadEvent) {
            const o = other(fav);
            const pFav = fav === a.roster_id ? p : 1 - p;
            const pct = Math.round(pFav * 100);
            const fo = d.owners[fav];
            const oo = d.owners[o.roster_id];
            out.push({
              key: `odds:${y}:${d.week}:${mid}:${fav}:${pct}`,
              category: "swing",
              audience: "owners",
              owners: [oa, ob],
              title: `${name(fav)} is the favorite`,
              body: `Rough win chance ${pct}% for ${name(fav)} against ${name(o.roster_id)}, ${f1(pts(fav))} to ${f1(o.points)}.`,
              perOwner: {
                [fo]: { title: "You are the favorite", body: `Rough win chance ${pct}% against ${name(o.roster_id)}, ${f1(pts(fav))} to ${f1(o.points)}. A guess from the score and who still has games to play.` },
                [oo]: { title: "You are the underdog", body: `${name(fav)} has the edge, your rough win chance is ${100 - pct}%. ${f1(o.points)} to ${f1(pts(fav))}. A guess from the score and who still has games to play.` },
              },
              url: "/live",
              ttl: 900,
            });
            favAt = nowMs;
          }
        }
      }
      curS[mid] = { lead, fav, leadAt, favAt };
    }
    next.swing = { season: y, week: d.week, byMatchup: curS };
  }

  if (!weekDone) return { events: out, state: next };

  // Matchup finals: every NFL game of the week is over.
  const sides = ps.flatMap(([a, b]) => [a, b]);
  const top = sides.reduce((p, c) => (c.points > p.points ? c : p));
  const close = ps.reduce((p, c) => (Math.abs(c[0].points - c[1].points) < Math.abs(p[0].points - p[1].points) ? c : p));
  const summary = `High score: ${name(top.roster_id)}, ${f1(top.points)}. Closest game: ${name(close[0].roster_id)} and ${name(close[1].roster_id)}, ${f1(Math.abs(close[0].points - close[1].points))} apart.`;
  const perOwner: Record<string, { title: string; body: string }> = {};
  for (const [a, b] of ps) {
    for (const [me, op] of [[a, b], [b, a]] as const) {
      const o = d.owners[me.roster_id];
      if (!o) continue;
      const res = me.points === op.points ? "You tied" : me.points > op.points ? "You beat" : "You lost to";
      perOwner[o] = { title: `Week ${d.week} is final`, body: `${res} ${name(op.roster_id)}, ${f1(me.points)} to ${f1(op.points)}. ${summary}` };
    }
  }
  out.push({
    key: `final:${y}:${d.week}`,
    category: "finals",
    audience: "league",
    owners: Object.keys(perOwner),
    title: `Week ${d.week} is final`,
    body: summary,
    url: "/whats-new",
    perOwner,
  });

  // League records, checked once the week is final.
  if (st.records) {
    const rec: Records = JSON.parse(JSON.stringify(st.records));
    const scored = sides.filter((s) => s.points > 0);
    const low = scored.length ? scored.reduce((p, c) => (c.points < p.points ? c : p)) : { roster_id: 0, points: 0 };
    const big = ps.reduce((p, c) => (Math.abs(c[0].points - c[1].points) > Math.abs(p[0].points - p[1].points) ? c : p));
    const bigM = Math.abs(big[0].points - big[1].points);
    if (top.points > rec.high.points) {
      out.push(recordEvent(d, "high", `${name(top.roster_id)} scored ${f1(top.points)}, the most in league history.`, rec.high, [d.owners[top.roster_id]]));
      rec.high = { points: top.points, name: name(top.roster_id), season: y, week: d.week };
    }
    if (low.points > 0 && low.points < rec.low.points) {
      out.push(recordEvent(d, "low", `${name(low.roster_id)} scored ${f1(low.points)}, the fewest in league history.`, rec.low, [d.owners[low.roster_id]]));
      rec.low = { points: low.points, name: name(low.roster_id), season: y, week: d.week };
    }
    if (bigM > rec.margin.points) {
      const [w, l] = big[0].points > big[1].points ? big : [big[1], big[0]];
      out.push(recordEvent(d, "margin", `${name(w.roster_id)} beat ${name(l.roster_id)} by ${f1(bigM)}, the biggest win in league history.`, rec.margin, [d.owners[w.roster_id], d.owners[l.roster_id]]));
      rec.margin = { points: bigM, name: name(w.roster_id), other: name(l.roster_id), season: y, week: d.week };
    }
    next.records = rec;
  }

  // Playoff clinches and eliminations, once the rosters' records include this week.
  if (d.week < d.playoffStart && d.rosters.length) {
    const perWeek = d.hasMedian ? 2 : 1;
    const played = d.rosters.reduce((s, r) => s + r.wins + r.losses + r.ties, 0) / d.rosters.length;
    if (played === d.week * perWeek) {
      const left = (d.playoffStart - 1 - d.week) * perWeek;
      const cur = (r: RosterRec) => r.wins + r.ties / 2;
      for (const r of d.rosters) {
        const o = d.owners[r.roster_id];
        if (!o) continue;
        const others = d.rosters.filter((x) => x.roster_id !== r.roster_id);
        const canCatch = others.filter((x) => cur(x) + left >= cur(r)).length;
        const surelyAhead = others.filter((x) => cur(x) > cur(r) + left).length;
        if (canCatch < d.playoffTeams)
          out.push({
            key: `clinch:${y}:${o}`,
            category: "playoffs",
            audience: "league",
            owners: [o],
            title: "Playoff spot clinched",
            body: `${name(r.roster_id)} clinched a playoff spot.`,
            url: `/standings/${y}`,
            perOwner: { [o]: { title: "You clinched a playoff spot", body: "No matter what happens from here, you are in the playoffs." } },
          });
        else if (surelyAhead >= d.playoffTeams)
          out.push({
            key: `elim:${y}:${o}`,
            category: "playoffs",
            audience: "league",
            owners: [o],
            title: "Out of the playoff race",
            body: `${name(r.roster_id)} can no longer make the playoffs.`,
            url: `/standings/${y}`,
            perOwner: { [o]: { title: "Out of the playoff race", body: "You can no longer make the playoffs this season." } },
          });
      }
    }
  }

  return { events: out, state: next };
}

function recordEvent(d: LeagueData, kind: "high" | "low" | "margin", body: string, old: Mark, owners: string[]): AlertEvent {
  return {
    key: `rec:${kind}:${d.season}:${d.week}`,
    category: "records",
    audience: "league",
    owners: owners.filter(Boolean),
    title: "League record",
    body: `${body} The old mark was ${f1(old.points)} by ${old.name} (${old.season}, week ${old.week}).`,
    url: "/records",
  };
}
