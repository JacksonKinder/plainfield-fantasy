// Pure logic for league alerts: input checks, quiet hours, who gets what, and event detection from Sleeper data.
// No network, database or Deno APIs here, so the same file runs in the edge function and under `node --test`.

export const CATEGORIES = ["finals", "close", "moves", "lineup", "playoffs", "champion", "records", "recap", "points", "bigplay", "injury"] as const;
export type Category = (typeof CATEGORIES)[number];

export type AlertEvent = {
  key: string; // unique; an event is sent at most once
  category: Category;
  audience: "league" | "owners"; // "owners": only the managers in `owners` get it (lineup reminders)
  owners: string[]; // managers this event is about
  title: string;
  body: string;
  url: string;
  perOwner?: Record<string, { title: string; body: string }>;
  urgency?: "normal" | "high";
  ttl?: number; // seconds the push service may hold it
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
};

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
};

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
  return {
    ok: true,
    value: { endpoint: sub.endpoint as string, p256dh, auth, ownerId, categories, mineOnly: b.mineOnly, quietStart: qs, quietEnd: qe, tz: b.tz },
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
export function messageFor(ev: AlertEvent, sub: Pick<Sub, "owner_id" | "categories" | "mine_only">): { title: string; body: string; url: string } | null {
  if (!sub.categories.includes(ev.category)) return null;
  const mine = sub.owner_id !== null && ev.owners.includes(sub.owner_id);
  if (ev.audience === "owners" && !mine) return null;
  if (sub.mine_only && !mine) return null;
  if (ev.coveredBy && mine && sub.categories.includes(ev.coveredBy)) return null;
  const own = mine ? ev.perOwner?.[sub.owner_id as string] : undefined;
  return { title: own?.title ?? ev.title, body: own?.body ?? ev.body, url: ev.url };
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
};

/** What the last run saw, so the next run can tell what changed. */
export type DetectState = {
  records?: Records;
  recapWeek?: number;
  pts?: { season: string; week: number; byRoster: Record<number, Record<string, number>> }; // each starter's points so far
  injury?: Record<string, string>; // player id -> injury status ("" when healthy), for players on a roster
};

/** One update that adds this many points to one starter is a big play (a long touchdown is about 12 or more). */
export const BIG_PLAY = 12;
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
        if (p.t && playing.has(p.t) && p.i && INJURED.has(p.i)) issues.push(`${p.n} (${p.p}) is listed ${p.i === "Sus" ? "suspended" : p.i === "IR" ? "on IR" : p.i.toLowerCase()} and plays today.`);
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
    const cur: Record<number, Record<string, number>> = {};
    for (const m of d.matchups) {
      if (m.matchup_id === null || m.matchup_id === undefined || !m.starters) continue;
      const mine: Record<string, number> = {};
      for (const pid of m.starters) if (pid && pid !== "0") mine[pid] = m.players_points?.[pid] ?? 0;
      cur[m.roster_id] = mine;
    }
    next.pts = { season: y, week: d.week, byRoster: cur };
    // Once every NFL game is over, later changes are stat corrections, so they stay quiet.
    if (prev && !weekDone) {
      for (const m of d.matchups) {
        const before = prev[m.roster_id];
        const owner = d.owners[m.roster_id];
        if (!before || !owner || !cur[m.roster_id]) continue;
        const changes = Object.entries(cur[m.roster_id])
          .filter(([pid, v]) => pid in before && Math.abs(v - before[pid]) >= 0.05)
          .map(([pid, v]) => ({ pid, delta: v - before[pid], total: v }))
          .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));
        if (!changes.length) continue;
        const them = d.matchups.find((x) => x.roster_id !== m.roster_id && x.matchup_id === m.matchup_id);
        const shown = changes.slice(0, 4).map((c) => `${pname(c.pid)} ${signed(c.delta)} (${c.total.toFixed(1)})`);
        const more = changes.length > 4 ? ` and ${changes.length - 4} more` : "";
        const score = them ? (m.points === them.points ? ` Tied with ${name(them.roster_id)}, ${f1(m.points)} each.` : ` You ${m.points > them.points ? "lead" : "trail"} ${name(them.roster_id)}, ${f1(m.points)} to ${f1(them.points)}.`) : "";
        out.push({
          key: `pts:${y}:${d.week}:${m.roster_id}:${m.points.toFixed(2)}`,
          category: "points",
          audience: "owners",
          owners: [owner],
          title: "Your players scored",
          body: `${shown.join(", ")}${more}.${score}`,
          url: "/live",
          ttl: 600,
        });
        for (const c of changes.filter((x) => x.delta >= BIG_PLAY)) {
          const p = d.players[c.pid];
          const what = `${pname(c.pid)}${p ? ` (${p.p})` : ""} just added ${f1(c.delta)} points, ${f1(c.total)} so far.`;
          out.push({
            key: `big:${y}:${d.week}:${c.pid}:${c.total.toFixed(2)}`,
            category: "bigplay",
            audience: "league",
            owners: [owner],
            title: "Big play",
            body: `${what.replace(" just added", ` on ${name(m.roster_id)}'s team just added`)}`,
            perOwner: { [owner]: { title: "Big play on your team", body: what } },
            url: "/live",
            urgency: "high",
            ttl: 900,
            coveredBy: "points",
          });
        }
      }
    }
  }

  // Injury status changes for players on a roster. Sleeper's player table updates once a day, so this is a daily check.
  if (inSeason && d.rosterPlayers && Object.keys(d.players).length) {
    const now: Record<string, string> = {};
    for (const pids of Object.values(d.rosterPlayers)) for (const pid of pids) if (d.players[pid]) now[pid] = d.players[pid].i ?? "";
    if (st.injury) {
      const day = etDate(d.now);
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
          title: "Close game, late",
          body: `${name(hi.roster_id)} leads ${name(lo.roster_id)}, ${f1(hi.points)} to ${f1(lo.points)}, with the last games under way.`,
          url: "/live",
          urgency: "high",
          ttl: 1800,
        });
      }
    }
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
