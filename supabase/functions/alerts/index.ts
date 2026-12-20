// League alerts edge function. Two routes:
//   POST /alerts/api   called by the website: get the public key, save, read, remove or test a browser's alert settings.
//   POST /alerts/tick  called by pg_cron every 30 seconds: read Sleeper, find new league events, send web push.
// Deploy with JWT verification off: /api is public on purpose (it only accepts real browser push services and the
// site's own origins), and /tick checks a random secret that only the database knows.
import webpush from "web-push";
import postgres from "postgres";
import { ESPN_INJURIES_URL, liveInjuries } from "./espn.ts";
import { DIGEST_MAX, PUSH_TRIES, detect, digestMessage, inQuiet, isMuted, messageFor, parseKey, parseSave, pushRetryDelayMs, pushRetryable, queueable, type AlertEvent, type DetectState, type LeagueData, type NflGame, type Player, type RosterRec, type Sub } from "./logic.ts";

const LEAGUE_ID = "1387654482015293440"; // the 2026 Sleeper league; change this when next season's league is created
const SITE = "https://www.plainfieldfantasy.link";
const ORIGINS = new Set([SITE, "https://plainfieldfantasy.link", "https://plainfield-fantasy-seven.vercel.app", "http://localhost:3100"]);
const SLEEPER = "https://api.sleeper.app";
const MAX_SUBS = 300;
const POSITIONS = new Set(["QB", "RB", "WR", "TE", "K", "DEF"]);

const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { prepare: false, max: 3 });

/* ---------- helpers ---------- */

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Sleeper's CDN may answer with data more than a minute old (s-maxage=60 plus stale-while-revalidate), which made points, lead and
// final alerts late. A query string it has not seen gets a fresh answer. Not used for the 5 MB player table, which is daily anyway.
const fresh = (url: string) => `${url}${url.includes("?") ? "&" : "?"}t=${Date.now()}`;

// One quick retry on no answer, 429 or a server error, so a passing blip on Sleeper does not cost a minute of alerts.
async function getJson<T>(url: string, timeoutMs = 10000, tries = 2): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    let r: Response;
    try {
      r = await fetch(url, { signal: AbortSignal.timeout(timeoutMs), headers: { accept: "application/json" } });
    } catch (e) {
      if (attempt >= tries) throw e;
      await sleep(500);
      continue;
    }
    if (r.ok) return (await r.json()) as T;
    await r.body?.cancel();
    if (attempt >= tries || (r.status !== 429 && r.status < 500)) throw new Error(`${url} -> ${r.status}`);
    await sleep(500);
  }
}

function sameSecret(a: string, b: string) {
  if (a.length !== b.length) return false;
  let x = 0;
  for (let i = 0; i < a.length; i++) x |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return x === 0;
}

let vapid: { publicKey: string; privateKey: string } | null = null;
async function getVapid() {
  if (vapid) return vapid;
  let rows = await sql`select value from alerts.config where key = 'vapid'`;
  if (!rows.length) {
    // Created once, here on the server. Only the public half ever leaves it.
    const k = webpush.generateVAPIDKeys();
    await sql`insert into alerts.config (key, value) values ('vapid', ${JSON.stringify(k)}) on conflict (key) do nothing`;
    rows = await sql`select value from alerts.config where key = 'vapid'`;
  }
  vapid = JSON.parse(rows[0].value);
  return vapid!;
}

type Msg = { title: string; body: string; url: string };
// pg_net stops waiting for a tick after 55 s, and a tick still running then can overlap the next one. Past this many
// milliseconds into a tick, the optional slow work (retrying a push, refreshing the player table) is skipped.
const TICK_BUDGET_MS = 20_000;

// pg_cron starts a check every 30 seconds. A check still running holds this lease, and one that finds it held skips its turn, so two
// checks never write the same saved state at once. A lease left by a check that died runs out on its own.
const LEASE_MS = 55_000;
async function takeLease(id: string): Promise<boolean> {
  const now = Date.now();
  const rows = await sql`insert into alerts.state (key, value) values ('lease', ${sql.json({ id, until: now + LEASE_MS } as never)})
    on conflict (key) do update set value = excluded.value, updated_at = now()
    where (alerts.state.value->>'until')::bigint < ${now}
    returning key`;
  return rows.length > 0;
}
async function dropLease(id: string) {
  await sql`delete from alerts.state where key = 'lease' and value->>'id' = ${id}`;
}

async function push(sub: Pick<Sub, "endpoint" | "p256dh" | "auth">, msg: Msg, tag: string, ev?: AlertEvent, retryUntil = Infinity): Promise<"ok" | "gone" | "error"> {
  const v = await getVapid();
  for (let attempt = 1; ; attempt++) {
    try {
      await webpush.sendNotification({ endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } }, JSON.stringify({ ...msg, tag }), {
        vapidDetails: { subject: SITE, publicKey: v.publicKey, privateKey: v.privateKey },
        TTL: ev?.ttl ?? 6 * 3600,
        urgency: ev?.urgency ?? "normal",
        timeout: 10000,
      });
      return "ok";
    } catch (e) {
      const err = e as { statusCode?: number; headers?: Record<string, string>; message?: string };
      const code = err.statusCode;
      // A passing failure is tried again at once; until now it simply cost that device the alert.
      if (attempt < PUSH_TRIES && pushRetryable(code) && Date.now() < retryUntil) {
        await sleep(pushRetryDelayMs(err.headers?.["retry-after"]));
        continue;
      }
      // Push service host and status only: the endpoint path is a per-device token, so it stays out of the logs.
      console.error("push failed", new URL(sub.endpoint).host, code ?? "no response", `try ${attempt}`, String(err.message ?? e).slice(0, 160));
      return code === 404 || code === 410 ? "gone" : "error";
    }
  }
}

/* ---------- public API for the website ---------- */

function corsHeaders(origin: string | null): Record<string, string> {
  return origin && ORIGINS.has(origin)
    ? { "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "content-type", Vary: "Origin" }
    : {};
}

async function api(req: Request): Promise<Response> {
  const origin = req.headers.get("origin");
  const headers = { ...corsHeaders(origin), "Content-Type": "application/json" };
  const reply = (status: number, data: unknown) => new Response(JSON.stringify(data), { status, headers });
  if (!origin || !ORIGINS.has(origin)) return reply(403, { error: "not allowed" });
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (req.method !== "POST") return reply(405, { error: "use POST" });
  const text = await req.text();
  if (text.length > 4096) return reply(413, { error: "too big" });
  let body: Record<string, unknown>;
  try {
    body = JSON.parse(text);
  } catch {
    return reply(400, { error: "bad request" });
  }

  switch (body.action) {
    case "config":
      return reply(200, { publicKey: (await getVapid()).publicKey });

    case "save": {
      const p = parseSave(body);
      if (!p.ok) return reply(400, { error: p.error });
      const s = p.value;
      const existing = await sql`select auth from alerts.subscriptions where endpoint = ${s.endpoint}`;
      if (existing.length && existing[0].auth !== s.auth) return reply(403, { error: "not allowed" });
      if (!existing.length) {
        const [{ n }] = await sql`select count(*)::int as n from alerts.subscriptions`;
        if (n >= MAX_SUBS) return reply(429, { error: "sign-ups are full" });
      }
      await sql`
        insert into alerts.subscriptions (endpoint, p256dh, auth, owner_id, categories, mine_only, quiet_start, quiet_end, tz, watch, league_level, digest)
        values (${s.endpoint}, ${s.p256dh}, ${s.auth}, ${s.ownerId}, ${s.categories}, ${s.mineOnly}, ${s.quietStart}, ${s.quietEnd}, ${s.tz}, ${s.watch}, ${s.leagueLevel}, ${s.digest})
        on conflict (endpoint) do update set
          p256dh = excluded.p256dh, owner_id = excluded.owner_id, categories = excluded.categories, mine_only = excluded.mine_only,
          quiet_start = excluded.quiet_start, quiet_end = excluded.quiet_end, tz = excluded.tz, watch = excluded.watch, league_level = excluded.league_level, digest = excluded.digest, updated_at = now(), failures = 0
        where alerts.subscriptions.auth = excluded.auth`;
      return reply(200, { saved: true });
    }

    case "get": {
      const k = parseKey(body);
      if (!k) return reply(400, { error: "bad request" });
      const rows = await sql`
        select owner_id, categories, mine_only, quiet_start, quiet_end, tz, watch, league_level, digest, muted_until from alerts.subscriptions
        where endpoint = ${k.endpoint} and auth = ${k.auth}`;
      return reply(200, rows.length ? { saved: true, prefs: rows[0] } : { saved: false });
    }

    case "remove": {
      const k = parseKey(body);
      if (!k) return reply(400, { error: "bad request" });
      await sql`delete from alerts.subscriptions where endpoint = ${k.endpoint} and auth = ${k.auth}`;
      return reply(200, { removed: true });
    }

    case "test": {
      const k = parseKey(body);
      if (!k) return reply(400, { error: "bad request" });
      const rows = await sql<Sub[]>`
        update alerts.subscriptions set last_test_at = now()
        where endpoint = ${k.endpoint} and auth = ${k.auth} and (last_test_at is null or last_test_at < now() - interval '1 minute')
        returning endpoint, p256dh, auth`;
      if (!rows.length) return reply(429, { error: "Not saved yet, or a test went out less than a minute ago." });
      const r = await push(rows[0], { title: "Alerts are on", body: "This is a test from Plainfield Fantasy. League alerts will look like this.", url: "/alerts" }, "test");
      if (r === "gone") await sql`delete from alerts.subscriptions where endpoint = ${k.endpoint}`;
      return reply(r === "ok" ? 200 : 502, { sent: r === "ok" });
    }

    case "mute": {
      // hours 24 mutes everything for a day, hours 0 turns it back on. Only the device's own secret can do either.
      const k = parseKey(body);
      if (!k || (body.hours !== 0 && body.hours !== 24)) return reply(400, { error: "bad request" });
      const rows =
        body.hours === 0
          ? await sql`update alerts.subscriptions set muted_until = null where endpoint = ${k.endpoint} and auth = ${k.auth} returning muted_until`
          : await sql`update alerts.subscriptions set muted_until = now() + interval '24 hours' where endpoint = ${k.endpoint} and auth = ${k.auth} returning muted_until`;
      return reply(rows.length ? 200 : 404, { mutedUntil: rows[0]?.muted_until ?? null });
    }

    case "status": {
      // When the every-minute check last finished. Nothing private in it.
      const [h] = await sql`select value from alerts.state where key = 'health'`;
      return reply(200, { lastTick: (h?.value as { at?: string } | undefined)?.at ?? null });
    }

    default:
      return reply(400, { error: "unknown action" });
  }
}

/* ---------- the every-minute check ---------- */

type Meta = {
  at: number;
  season: string;
  playoffStart: number;
  playoffTeams: number;
  hasMedian: boolean;
  owners: Record<number, string>;
  names: Record<string, string>;
  rosters: RosterRec[];
  rosterPlayers?: Record<number, string[]>;
};
type Players = { date: string; afterMorning: boolean; map: Record<string, Player> };
type SiteStatus = { at: number; season: string | null; latestWeek: number | null };

const etDate = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(d);
const etMinutes = (d: Date) => {
  const [h, m] = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hour: "numeric", minute: "numeric", hourCycle: "h23" }).format(d).split(":").map(Number);
  return (h % 24) * 60 + m;
};

async function loadState(): Promise<Record<string, unknown>> {
  const rows = await sql`select key, value from alerts.state`;
  return Object.fromEntries(rows.map((r) => [r.key, r.value]));
}
async function saveState(key: string, value: unknown) {
  await sql`insert into alerts.state (key, value) values (${key}, ${sql.json(value as never)})
    on conflict (key) do update set value = excluded.value, updated_at = now()`;
}

async function loadMeta(st: Record<string, unknown>, now: Date): Promise<Meta> {
  const old = st.meta as Meta | undefined;
  if (old && now.getTime() - old.at < 15 * 60 * 1000) return old;
  // deno-lint-ignore no-explicit-any
  let league: any, users: any[], rosters: any[];
  try {
    [league, users, rosters] = await Promise.all([
      getJson(fresh(`${SLEEPER}/v1/league/${LEAGUE_ID}`)),
      getJson<any[]>(fresh(`${SLEEPER}/v1/league/${LEAGUE_ID}/users`)),
      getJson<any[]>(fresh(`${SLEEPER}/v1/league/${LEAGUE_ID}/rosters`)),
    ]);
  } catch (e) {
    if (!old) throw e;
    console.error("meta: kept the saved copy", String(e)); // tried again next minute
    return old;
  }
  const meta: Meta = {
    at: now.getTime(),
    season: String(league.season),
    playoffStart: league.settings?.playoff_week_start ?? 15,
    playoffTeams: league.settings?.playoff_teams ?? 6,
    hasMedian: league.settings?.league_average_match === 1,
    owners: Object.fromEntries(rosters.filter((r) => r.owner_id).map((r) => [r.roster_id, String(r.owner_id)])),
    names: Object.fromEntries(users.map((u) => [String(u.user_id), String(u.display_name ?? "A manager")])),
    rosters: rosters.map((r) => ({ roster_id: r.roster_id, wins: r.settings?.wins ?? 0, losses: r.settings?.losses ?? 0, ties: r.settings?.ties ?? 0 })),
    rosterPlayers: Object.fromEntries(rosters.map((r) => [r.roster_id, (r.players ?? []).map(String)])),
  };
  await saveState("meta", meta);
  return meta;
}

async function loadPlayers(st: Record<string, unknown>, now: Date): Promise<Players> {
  const old = st.players as Players | undefined;
  const today = etDate(now);
  const morningDone = etMinutes(now) >= 11 * 60 + 35; // after Sunday inactives for the early games
  // Sleeper asks for the 5 MB player table at most about once a day: once after 11:35 Eastern (and once on first run).
  if (old && (old.date === today ? old.afterMorning || !morningDone : !morningDone)) return old;
  if (old && Date.now() - now.getTime() > TICK_BUDGET_MS) return old; // a slow tick: refresh next minute instead
  // deno-lint-ignore no-explicit-any
  let raw: Record<string, any>;
  try {
    raw = await getJson(`${SLEEPER}/v1/players/nfl`, 25000, 1); // about 5 MB; one try, since a failure keeps the saved table and the next minute tries again
  } catch (e) {
    // Until now a failed download here stopped every alert until it worked. Keep yesterday's table and try again next minute.
    if (!old) throw e;
    console.error("players: kept the saved table", String(e));
    return old;
  }
  const map: Record<string, Player> = {};
  for (const [id, p] of Object.entries(raw)) {
    if (!POSITIONS.has(p.position)) continue;
    const n = p.full_name || `${p.first_name ?? ""} ${p.last_name ?? ""}`.trim() || id;
    map[id] = { n, p: p.position, t: p.team ?? null, i: p.injury_status ?? null };
  }
  const fresh: Players = { date: today, afterMorning: morningDone, map };
  await saveState("players", fresh);
  return fresh;
}

async function loadSite(st: Record<string, unknown>, now: Date): Promise<SiteStatus> {
  const old = st.site as SiteStatus | undefined;
  if (old && now.getTime() - old.at < 10 * 60 * 1000) return old;
  let site: SiteStatus = { at: now.getTime(), season: old?.season ?? null, latestWeek: old?.latestWeek ?? null };
  try {
    const s = await getJson<{ season: number; latestWeek: number }>(`${SITE}/status.json`);
    if (Number.isInteger(s.latestWeek)) site = { at: now.getTime(), season: String(s.season), latestWeek: s.latestWeek };
  } catch (e) {
    console.error("status.json", String(e));
  }
  await saveState("site", site);
  return site;
}

type LiveInj = { playersDate: string; at: number; map: Record<string, string> };

// Game-day injury news from ESPN. Off until the owner turns it on, because ESPN's feed is undocumented and not licensed for this.
// Turn on:  insert into alerts.config (key, value) values ('espn_injuries', 'on');   Turn off: delete that row.
// Statuses stay until Sleeper's own table is refreshed (then Sleeper is trusted again) or ESPN lists the player differently.
async function loadLiveInjury(st: Record<string, unknown>, now: Date, players: Players, want: string[], anyLive: boolean): Promise<Record<string, string>> {
  const [on] = await sql`select value from alerts.config where key = 'espn_injuries'`;
  if (on?.value !== "on") return {};
  const old = st.liveInj as LiveInj | undefined;
  const valid = old && old.playersDate === players.date ? old : null;
  if (!anyLive || (valid && now.getTime() - valid.at < 5 * 60 * 1000)) return valid?.map ?? {};
  try {
    const found = liveInjuries(await getJson<unknown>(ESPN_INJURIES_URL), players.map, want);
    const map = { ...(valid?.map ?? {}), ...found };
    await saveState("liveInj", { playersDate: players.date, at: now.getTime(), map } satisfies LiveInj);
    return map;
  } catch (e) {
    console.error("espn injuries", String(e)); // never let a side feed stop the main check
    return valid?.map ?? {};
  }
}

// Quiet-hour news waits here until quiet hours end, then goes out as one summary (flushDigests).
async function queueForDigest(subId: number, key: string, m: Msg) {
  const [{ n }] = await sql`select count(*)::int as n from alerts.pending where sub_id = ${subId}`;
  if (n >= DIGEST_MAX) return;
  await sql`insert into alerts.pending (sub_id, event_key, title, body, url)
    values (${subId}, ${key}, ${m.title.slice(0, 200)}, ${m.body.slice(0, 1000)}, ${m.url.slice(0, 200)})
    on conflict (sub_id, event_key) do nothing`;
}

async function flushDigests(now: Date): Promise<number> {
  await sql`delete from alerts.pending where created_at < now() - interval '24 hours'`;
  const rows = await sql<{ sub_id: number; title: string; body: string }[]>`select sub_id, title, body from alerts.pending order by sub_id, created_at`;
  if (!rows.length) return 0;
  const by = new Map<number, { title: string; body: string }[]>();
  for (const r of rows) by.set(r.sub_id, [...(by.get(r.sub_id) ?? []), { title: r.title, body: r.body }]);
  const subs = await sql<Sub[]>`select id, endpoint, p256dh, auth, tz, quiet_start, quiet_end, muted_until from alerts.subscriptions where id in ${sql([...by.keys()])}`;
  let sent = 0;
  for (const s of subs) {
    if (inQuiet(now, s.tz, s.quiet_start, s.quiet_end) || isMuted(s, now)) continue; // still quiet or muted: keep waiting (rows expire after a day)
    const r = await push(s, digestMessage(by.get(s.id) ?? []), "digest", undefined, now.getTime() + TICK_BUDGET_MS);
    if (r === "ok") {
      sent++;
      await sql`delete from alerts.pending where sub_id = ${s.id}`;
      await sql`update alerts.subscriptions set last_sent_at = now(), failures = 0 where id = ${s.id}`;
    } else if (r === "gone") {
      await sql`delete from alerts.subscriptions where id = ${s.id}`; // the waiting rows go with it
    } else {
      await sql`update alerts.subscriptions set failures = failures + 1 where id = ${s.id}`;
      await sql`delete from alerts.subscriptions where id = ${s.id} and failures >= 20`;
    }
  }
  return sent;
}

async function tick(): Promise<Record<string, unknown>> {
  const now = new Date();
  const st = await loadState();
  // deno-lint-ignore no-explicit-any
  const nfl = await getJson<any>(fresh(`${SLEEPER}/v1/state/nfl`));
  const meta = await loadMeta(st, now);
  const week: number = nfl.week ?? 0;
  const leg: number = nfl.leg ?? week;
  const legs = [leg, leg - 1].filter((x) => x > 0);
  // deno-lint-ignore no-explicit-any
  const [matchups, schedule, bracket, ...txs] = await Promise.all<any>([
    week > 0 ? getJson(fresh(`${SLEEPER}/v1/league/${LEAGUE_ID}/matchups/${week}`)) : [],
    // Without a schedule every game looks finished, which skews the win chance (a false "clear favorite" alert): use the saved copy.
    getJson(fresh(`${SLEEPER}/schedule/nfl/regular/${meta.season}`)).catch((e) => {
      console.error("schedule: using the saved copy", String(e));
      return null;
    }),
    week >= meta.playoffStart ? getJson(fresh(`${SLEEPER}/v1/league/${LEAGUE_ID}/winners_bracket`)) : [],
    ...legs.map((l) => getJson(fresh(`${SLEEPER}/v1/league/${LEAGUE_ID}/transactions/${l}`))),
  ]);
  const gotSchedule = Array.isArray(schedule);
  const games: NflGame[] = gotSchedule
    ? schedule.map((g: NflGame) => ({ week: g.week, date: g.date, home: g.home, away: g.away, status: g.status }))
    : ((st.schedule as NflGame[] | undefined) ?? []);
  if (gotSchedule && JSON.stringify(games) !== JSON.stringify(st.schedule)) await saveState("schedule", games);
  const players = await loadPlayers(st, now);
  const site = await loadSite(st, now);
  // Players on any device's watch list. Watch alerts are only built for these.
  const watched = (await sql`select distinct unnest(watch) as pid from alerts.subscriptions`).map((r) => String(r.pid));
  const anyLive = games.some((g) => g.week === week && g.status === "in_game");
  const liveInjury = await loadLiveInjury(st, now, players, [...Object.values(meta.rosterPlayers ?? {}).flat(), ...watched], anyLive);

  const data: LeagueData = {
    now,
    season: meta.season,
    week,
    seasonType: String(nfl.season_type ?? ""),
    playoffStart: meta.playoffStart,
    playoffTeams: meta.playoffTeams,
    hasMedian: meta.hasMedian,
    owners: meta.owners,
    names: meta.names,
    rosters: meta.rosters,
    rosterPlayers: meta.rosterPlayers ?? {},
    matchups: matchups ?? [],
    transactions: txs.flat(),
    bracket: bracket ?? [],
    schedule: games,
    players: players.map,
    playersFreshToday: players.date === etDate(now) && players.afterMorning,
    siteLatestWeek: site.season === meta.season ? site.latestWeek : null,
    watched,
    liveInjury,
  };
  const before: DetectState = {
    records: st.records as DetectState["records"],
    recapWeek: st.recapWeek as number | undefined,
    pts: st.pts as DetectState["pts"],
    injury: st.injury as DetectState["injury"],
    watch: st.watch as DetectState["watch"],
    swing: st.swing as DetectState["swing"],
  };
  const { events, state } = detect(data, before);

  // First run: remember everything that is already true without sending it, so nobody gets a pile of old news.
  const firstRun = !st.baseline;
  let sent = 0;
  let subs: Sub[] | null = null;
  for (const ev of events) {
    const fresh = await sql`insert into alerts.sent (key, title) values (${ev.key}, ${ev.title}) on conflict (key) do nothing returning key`;
    if (!fresh.length || firstRun) continue;
    subs ??= (await sql<Sub[]>`select id, endpoint, p256dh, auth, owner_id, categories, mine_only, quiet_start, quiet_end, tz, watch, league_level, digest, muted_until from alerts.subscriptions`) as Sub[];
    let n = 0;
    const targets: Sub[] = [];
    for (const s of subs) {
      const msg = messageFor(ev, s);
      if (!msg || isMuted(s, now)) continue;
      if (!inQuiet(now, s.tz, s.quiet_start, s.quiet_end)) targets.push(s);
      else if (s.digest && queueable(ev)) await queueForDigest(s.id, ev.key, msg); // news that keeps goes into the morning summary; the rest is skipped
    }
    for (let i = 0; i < targets.length; i += 20) {
      await Promise.all(
        targets.slice(i, i + 20).map(async (s) => {
          const r = await push(s, messageFor(ev, s)!, ev.key.slice(0, 64), ev, now.getTime() + TICK_BUDGET_MS);
          if (r === "ok") {
            n++;
            await sql`update alerts.subscriptions set last_sent_at = now(), failures = 0 where id = ${s.id}`;
          } else if (r === "gone") {
            await sql`delete from alerts.subscriptions where id = ${s.id}`;
          } else {
            await sql`update alerts.subscriptions set failures = failures + 1 where id = ${s.id}`;
            await sql`delete from alerts.subscriptions where id = ${s.id} and failures >= 20`;
          }
        }),
      );
    }
    sent += n;
    await sql`update alerts.sent set recipients = ${n} where key = ${ev.key}`;
  }

  if (state.records) await saveState("records", state.records);
  if (state.recapWeek !== undefined) await saveState("recapWeek", state.recapWeek);
  if (state.pts) await saveState("pts", state.pts);
  if (state.swing) await saveState("swing", state.swing);
  if (state.watch) await saveState("watch", state.watch);
  else if (st.watch && !watched.length) await sql`delete from alerts.state where key = 'watch'`; // nobody watches anyone: drop the baselines so an old one is never reused
  if (state.injury && JSON.stringify(state.injury) !== JSON.stringify(before.injury)) await saveState("injury", state.injury);
  if (firstRun) await saveState("baseline", { at: now.toISOString(), skipped: events.length });
  const digests = await flushDigests(now);
  await saveState("health", { at: now.toISOString(), week, events: events.length, sent, digests });
  if (now.getUTCHours() === 9 && now.getUTCMinutes() === 7) {
    await sql`delete from alerts.sent where created_at < now() - interval '200 days'`;
    // Points and big-play keys only guard against double sends within a day or two.
    await sql`delete from alerts.sent where (key like 'pts:%' or key like 'big:%' or key like 'watch:%' or key like 'opp:%' or key like 'lead:%' or key like 'odds:%' or key like 'winj:%') and created_at < now() - interval '14 days'`;
  }
  return { week, events: events.length, sent, digests, firstRun };
}

Deno.serve(async (req) => {
  const route = new URL(req.url).pathname.split("/").filter(Boolean).pop();
  try {
    if (route === "api") return await api(req);
    if (route === "tick") {
      const [cfg] = await sql`select value from alerts.config where key = 'cron_secret'`;
      if (!cfg || !sameSecret(req.headers.get("x-alerts-cron") ?? "", cfg.value)) return new Response("not allowed", { status: 403 });
      const id = crypto.randomUUID();
      if (!(await takeLease(id))) return Response.json({ skipped: "the previous check is still running" });
      try {
        return Response.json(await tick());
      } finally {
        await dropLease(id).catch((e) => console.error("lease", String(e))); // it runs out on its own after LEASE_MS
      }
    }
    return new Response("not found", { status: 404 });
  } catch (e) {
    console.error(route, String(e));
    return new Response(JSON.stringify({ error: "server error" }), { status: 500, headers: { ...corsHeaders(req.headers.get("origin")), "Content-Type": "application/json" } });
  }
});
