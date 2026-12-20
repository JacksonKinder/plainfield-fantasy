// Run: node --test tests/
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { PUSH_TRIES, bigPlayAt, detect, digestMessage, inQuiet, isMuted, messageFor, parseKey, parseSave, pushRetryDelayMs, pushRetryable, queueable, validEndpoint, winProb, type AlertEvent, type LeagueData, type Matchup, type NflGame } from "../supabase/functions/alerts/logic.ts";
import { computeRecords, rolloverSql, swapLeagueId } from "../scripts/new-season.mjs";
import { liveInjuries, normName } from "../supabase/functions/alerts/espn.ts";

const KEY = "BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM";
const AUTH = "tBHItJI5svbpez7KI4CCXg";
const okSave = {
  subscription: { endpoint: "https://fcm.googleapis.com/fcm/send/abc123", keys: { p256dh: KEY, auth: AUTH } },
  ownerId: "869661286601011200",
  categories: ["finals", "moves"],
  mineOnly: false,
  quietStart: 23,
  quietEnd: 8,
  tz: "America/Chicago",
};

test("only real push services are accepted", () => {
  for (const ok of [
    "https://fcm.googleapis.com/fcm/send/x",
    "https://web.push.apple.com/QGx",
    "https://api.push.apple.com/3/device/x",
    "https://updates.push.services.mozilla.com/wpush/v2/x",
    "https://wns2-par02p.notify.windows.com/w/?token=x",
  ])
    assert.ok(validEndpoint(ok), ok);
  for (const bad of [
    "http://fcm.googleapis.com/fcm/send/x",
    "https://fcm.googleapis.com.evil.com/x",
    "https://evilpush.apple.com/x",
    "https://storage.googleapis.com/x",
    "https://fcm.googleapis.com:8443/x",
    "https://user:pw@fcm.googleapis.com/x",
    "https://169.254.169.254/latest",
    "javascript:alert(1)",
    42,
  ])
    assert.equal(validEndpoint(bad), false, String(bad));
});

test("save requests are checked field by field", () => {
  const p = parseSave(okSave);
  assert.ok(p.ok);
  if (p.ok) assert.deepEqual(p.value.categories, ["finals", "moves"]);
  assert.equal(parseSave({ ...okSave, ownerId: "abc" }).ok, false);
  assert.equal(parseSave({ ...okSave, ownerId: null }).ok, true);
  assert.equal(parseSave({ ...okSave, categories: ["finals", "nukes"] }).ok, false);
  assert.equal(parseSave({ ...okSave, quietEnd: null }).ok, false);
  assert.equal(parseSave({ ...okSave, quietStart: 24 }).ok, false);
  assert.equal(parseSave({ ...okSave, tz: "Not/AZone" }).ok, false);
  assert.equal(parseSave({ ...okSave, mineOnly: "yes" }).ok, false);
  assert.equal(parseSave({ ...okSave, subscription: { ...okSave.subscription, keys: { p256dh: "short", auth: AUTH } } }).ok, false);
  assert.equal(parseKey({ endpoint: okSave.subscription.endpoint, auth: AUTH })?.auth, AUTH);
  assert.equal(parseKey({ endpoint: "https://example.com/x", auth: AUTH }), null);
});

test("quiet hours use the person's own time zone and wrap past midnight", () => {
  const t = new Date("2026-12-20T05:30:00Z"); // 11:30 pm in Chicago, 12:30 am in New York
  assert.equal(inQuiet(t, "America/Chicago", 23, 8), true);
  assert.equal(inQuiet(t, "America/Chicago", 8, 23), false);
  assert.equal(inQuiet(t, "America/New_York", 1, 8), false);
  assert.equal(inQuiet(t, "America/New_York", 0, 8), true);
  assert.equal(inQuiet(t, "America/New_York", null, null), false);
});

test("who gets which message", () => {
  const ev = { key: "k", category: "finals" as const, audience: "league" as const, owners: ["1", "2"], title: "T", body: "B", url: "/", perOwner: { "1": { title: "Mine", body: "You won" } } };
  assert.equal(messageFor(ev, { owner_id: "1", categories: ["finals"], mine_only: true })?.body, "You won");
  assert.equal(messageFor(ev, { owner_id: "3", categories: ["finals"], mine_only: false })?.body, "B");
  assert.equal(messageFor(ev, { owner_id: "3", categories: ["finals"], mine_only: true }), null);
  assert.equal(messageFor(ev, { owner_id: "1", categories: ["moves"], mine_only: false }), null);
  const own = { ...ev, audience: "owners" as const };
  assert.equal(messageFor(own, { owner_id: null, categories: ["finals"], mine_only: false }), null);
  assert.equal(messageFor(own, { owner_id: "2", categories: ["finals"], mine_only: false })?.body, "B");
});

/* ---------- detection ---------- */

function base(over: Partial<LeagueData> = {}): LeagueData {
  return {
    now: new Date("2026-12-22T15:00:00Z"),
    season: "2026",
    week: 15,
    seasonType: "regular",
    playoffStart: 15,
    playoffTeams: 6,
    hasMedian: true,
    owners: { 1: "a", 2: "b", 3: "c", 4: "d" },
    names: { a: "Ann", b: "Bo", c: "Cy", d: "Di" },
    rosters: [],
    matchups: [],
    transactions: [],
    bracket: [],
    schedule: [],
    players: {
      p1: { n: "Pat One", p: "RB", t: "CHI", i: null },
      p2: { n: "Sam Two", p: "WR", t: "BUF", i: "Out" },
      p3: { n: "Lee Three", p: "TE", t: "KC", i: null },
      p4: { n: "Max Four", p: "QB", t: "DAL", i: null },
    },
    playersFreshToday: false,
    siteLatestWeek: null,
    rosterPlayers: {},
    ...over,
  };
}
const g = (home: string, away: string, status: string, date = "2026-12-20", week = 15): NflGame => ({ week, date, home, away, status });
const m = (roster_id: number, matchup_id: number, points: number, starters: string[] = []): Matchup => ({ roster_id, matchup_id, points, starters });

test("trades and waiver claims read in plain words", () => {
  const { events } = detect(
    base({
      transactions: [
        { transaction_id: "t1", type: "trade", status: "complete", roster_ids: [1, 2], adds: { p1: 1, p2: 2 }, drops: { p1: 2, p2: 1 }, draft_picks: [{ season: "2027", round: 2, owner_id: 1, previous_owner_id: 2 }] },
        { transaction_id: "t2", type: "waiver", status: "complete", roster_ids: [3], adds: { p3: 3 }, drops: { p4: 3 } },
        { transaction_id: "t3", type: "waiver", status: "failed", roster_ids: [3], adds: { p3: 3 }, drops: null },
        { transaction_id: "t4", type: "free_agent", status: "complete", roster_ids: [3], adds: { p3: 3 }, drops: null },
      ],
    }),
    {},
  );
  assert.deepEqual(events.map((e) => e.key), ["tx:t1", "tx:t2"]);
  assert.equal(events[0].body, "Ann gets Pat One and a 2027 round 2 pick. Bo gets Sam Two.");
  assert.equal(events[1].body, "Cy added Lee Three, dropping Max Four.");
  assert.ok(!events.some((e) => /—/.test(e.body + e.title)), "no em dashes");
});

test("a week is final only when every NFL game is over", () => {
  const matchups = [m(1, 1, 120.44), m(2, 1, 101.1), m(3, 2, 99), m(4, 2, 98.5)];
  const live = detect(base({ matchups, schedule: [g("CHI", "BUF", "complete"), g("KC", "DAL", "in_game")] }), {});
  assert.ok(!live.events.some((e) => e.category === "finals"));
  const done = detect(base({ matchups, schedule: [g("CHI", "BUF", "complete"), g("KC", "DAL", "complete")] }), {});
  const f = done.events.find((e) => e.category === "finals")!;
  assert.equal(f.key, "final:2026:15");
  assert.equal(f.perOwner!.a.body.startsWith("You beat Bo, 120.4 to 101.1."), true);
  assert.equal(f.perOwner!.d.body.startsWith("You lost to Cy, 98.5 to 99.0."), true);
  assert.match(f.body, /High score: Ann, 120\.4\. Closest game: Cy and Di, 0\.5 apart\./);
});

test("close game late: all starters' games started, one still going, within 10", () => {
  const matchups = [m(1, 1, 100, ["p1", "p3"]), m(2, 1, 95, ["p2", "p4"])];
  const sched = (kc: string) => [g("CHI", "BUF", "complete"), g("KC", "DAL", kc)];
  const late = detect(base({ matchups, schedule: sched("in_game") }), {});
  const c = late.events.find((e) => e.category === "close")!;
  assert.equal(c.body, "Ann leads Bo, 100.0 to 95.0, with the last games under way.");
  assert.ok(!detect(base({ matchups, schedule: sched("pre_game") }), {}).events.some((e) => e.category === "close"));
  const wide = [m(1, 1, 130, ["p1", "p3"]), m(2, 1, 95, ["p2", "p4"])];
  assert.ok(!detect(base({ matchups: wide, schedule: sched("in_game") }), {}).events.some((e) => e.category === "close"));
});

test("lineup reminders: only after the morning injury refresh, only for the owner", () => {
  const sunday = (iso: string) =>
    base({
      now: new Date(iso),
      playersFreshToday: true,
      matchups: [m(1, 1, 0, ["p2", "0", "p1"]), m(2, 1, 0, ["p3", "p4"])],
      schedule: [g("BUF", "CHI", "pre_game", "2026-12-20"), g("KC", "DAL", "pre_game", "2026-12-20")],
    });
  assert.ok(!detect(sunday("2026-12-20T16:00:00Z"), {}).events.some((e) => e.category === "lineup")); // 11:00 am Eastern
  const ev = detect(sunday("2026-12-20T16:45:00Z"), {}).events.filter((e) => e.category === "lineup");
  assert.equal(ev.length, 1);
  assert.equal(ev[0].audience, "owners");
  assert.deepEqual(ev[0].owners, ["a"]);
  assert.equal(ev[0].body, "You have an empty starting spot. Sam Two (WR) is listed out and plays today.");
  const stale = { ...sunday("2026-12-20T16:45:00Z"), playersFreshToday: false };
  assert.ok(!detect(stale, {}).events.some((e) => e.category === "lineup"));
});

test("records, clinches, eliminations, champion and recap", () => {
  const records = {
    high: { points: 150, name: "Old", season: "2024", week: 3 },
    low: { points: 50, name: "Old", season: "2024", week: 4 },
    margin: { points: 90, name: "Old", other: "Older", season: "2023", week: 2, },
  };
  const d = base({
    week: 13,
    matchups: [m(1, 1, 160.2), m(2, 1, 60), m(3, 2, 49.5), m(4, 2, 70)],
    schedule: [g("CHI", "BUF", "complete", "2026-12-06", 13)],
    rosters: [
      { roster_id: 1, wins: 24, losses: 2, ties: 0 },
      { roster_id: 2, wins: 2, losses: 24, ties: 0 },
      { roster_id: 3, wins: 13, losses: 13, ties: 0 },
      { roster_id: 4, wins: 13, losses: 13, ties: 0 },
    ],
    playoffTeams: 2,
    siteLatestWeek: 13,
  });
  const { events, state } = detect(d, { records, recapWeek: 12 });
  const keys = events.map((e) => e.key);
  assert.ok(keys.includes("rec:high:2026:13") && keys.includes("rec:low:2026:13") && keys.includes("rec:margin:2026:13"));
  assert.equal(state.records!.high.points, 160.2);
  assert.ok(keys.includes("clinch:2026:a"), "24 wins with 2 games left cannot be caught by 13-win teams");
  assert.ok(keys.includes("elim:2026:b"), "2 + 2 games left is below two teams already at 13");
  assert.ok(!keys.some((k) => k.startsWith("clinch:2026:c") || k.startsWith("elim:2026:c")));
  assert.ok(keys.includes("recap:2026:13"));
  assert.equal(state.recapWeek, 13);
  // Same data again: records already updated, so no repeat record events.
  assert.ok(!detect(d, state).events.some((e) => e.category === "records"));

  const champ = detect(base({ bracket: [{ m: 7, r: 3, p: 1, w: 1, l: 2 }] }), {}).events.find((e) => e.category === "champion")!;
  assert.equal(champ.title, "Ann is the 2026 champion");
  assert.equal(champ.perOwner!.a.title, "You won the 2026 title");
});

test("records are not checked before rosters reflect the week", () => {
  const d = base({
    week: 13,
    matchups: [m(1, 1, 100), m(2, 1, 90)],
    schedule: [g("CHI", "BUF", "complete", "2026-12-06", 13)],
    rosters: [
      { roster_id: 1, wins: 23, losses: 1, ties: 0 },
      { roster_id: 2, wins: 1, losses: 23, ties: 0 },
    ],
    playoffTeams: 1,
  });
  assert.ok(!detect(d, {}).events.some((e) => e.category === "playoffs"), "12 games per team recorded, 26 expected");
});

test("real league data: 2026 week 14 reads as a sensible final", () => {
  const snap = JSON.parse(fs.readFileSync(new URL("../data/snapshot.json", import.meta.url), "utf8"));
  const s = snap.seasons.find((x: { league: { season: string } }) => x.league.season === "2026");
  const users = Object.fromEntries(s.users.map((u: { user_id: string; display_name: string }) => [u.user_id, u.display_name]));
  const owners = Object.fromEntries(s.rosters.map((r: { roster_id: number; owner_id: string }) => [r.roster_id, r.owner_id]));
  const d = base({
    week: 14,
    owners,
    names: users,
    matchups: s.matchups["14"],
    schedule: [g("CHI", "BUF", "complete", "2026-12-13", 14)],
  });
  const f = detect(d, {}).events.find((e) => e.category === "finals")!;
  assert.equal(Object.keys(f.perOwner!).length, 12);
  assert.match(f.perOwner!["869661286601011200"].body, /^You lost to joeyguiliano, 127\.1 to 154\.8\./);
});

/* ---------- step 3: points, big plays, injuries ---------- */

const pm = (roster_id: number, matchup_id: number, points: number, starters: string[], pp: Record<string, number>): Matchup => ({ roster_id, matchup_id, points, starters, players_points: pp });
const live = [g("CHI", "BUF", "in_game"), g("KC", "DAL", "in_game")];
const tick1 = () => base({ matchups: [pm(1, 1, 10, ["p1", "p3"], { p1: 6, p3: 4 }), pm(2, 1, 8, ["p2", "p4"], { p2: 8, p4: 0 })], schedule: live });

test("points: the first run of a week takes a baseline and says nothing", () => {
  const { events, state } = detect(tick1(), {});
  assert.ok(!events.some((e) => e.category === "points" || e.category === "bigplay"));
  assert.deepEqual(state.pts!.byRoster[1], { p1: 6, p3: 4 });
});

test("points: a scoring update goes to the owner only, with the matchup score", () => {
  const { state } = detect(tick1(), {});
  const d2 = base({ matchups: [pm(1, 1, 11.5, ["p1", "p3"], { p1: 7.5, p3: 4 }), pm(2, 1, 8, ["p2", "p4"], { p2: 8, p4: 0 })], schedule: live });
  const ev = detect(d2, state).events.filter((e) => e.category === "points");
  assert.equal(ev.length, 1);
  assert.equal(ev[0].audience, "owners");
  assert.deepEqual(ev[0].owners, ["a"]);
  assert.equal(ev[0].body, "Pat One +1.5 (7.5). You lead Bo, 11.5 to 8.0.");
  assert.match(ev[0].key, /^pts:2026:15:1:[0-9a-z]+$/);
  assert.equal(detect(d2, state).events.find((e) => e.category === "points")!.key, ev[0].key, "the same update always has the same key");
  // Nothing changed, nothing sent.
  assert.equal(detect(d2, detect(d2, state).state).events.filter((e) => e.category === "points").length, 0);
});

test("big play: 12 or more in one update reaches the league, and the owner is not told twice", () => {
  const { state } = detect(tick1(), {});
  const d2 = base({ matchups: [pm(1, 1, 24, ["p1", "p3"], { p1: 20, p3: 4 }), pm(2, 1, 8, ["p2", "p4"], { p2: 8, p4: 0 })], schedule: live });
  const evs = detect(d2, state).events;
  const big = evs.find((e) => e.category === "bigplay")!;
  assert.equal(big.body, "Pat One (RB) on Ann's team just added 14.0 points, 20.0 so far.");
  assert.equal(big.perOwner!.a.title, "Big play on your team");
  // Someone else with big plays on gets it. The owner with both types only gets the points update.
  assert.ok(messageFor(big, { owner_id: "c", categories: ["bigplay"], mine_only: false }));
  assert.equal(messageFor(big, { owner_id: "a", categories: ["bigplay", "points"], mine_only: false }), null);
  assert.ok(messageFor(big, { owner_id: "a", categories: ["bigplay"], mine_only: false }));
  assert.equal(messageFor(big, { owner_id: "c", categories: ["bigplay"], mine_only: true }), null);
  // Under 12 is not a big play.
  const small = base({ matchups: [pm(1, 1, 20, ["p1", "p3"], { p1: 15.9, p3: 4 }), pm(2, 1, 8, ["p2", "p4"], { p2: 8, p4: 0 })], schedule: live });
  assert.ok(!detect(small, state).events.some((e) => e.category === "bigplay"));
});

test("points: bench players, a new week and finished weeks stay quiet", () => {
  const { state } = detect(tick1(), {});
  // p4 is on the bench in the new data; its points moving does not count, and a lineup change is not a score.
  const bench = base({ matchups: [pm(1, 1, 10, ["p1", "p3"], { p1: 6, p3: 4, p4: 30 }), pm(2, 1, 8, ["p2"], { p2: 8, p4: 0 })], schedule: live });
  assert.equal(detect(bench, state).events.filter((e) => e.category === "points").length, 0);
  // A later week starts from a fresh baseline.
  const wk16 = base({ week: 16, matchups: [pm(1, 1, 5, ["p1"], { p1: 5 }), pm(2, 1, 0, ["p2"], { p2: 0 })], schedule: [g("CHI", "BUF", "in_game", "2026-12-27", 16)] });
  assert.equal(detect(wk16, state).events.filter((e) => e.category === "points").length, 0);
  // Every NFL game over: corrections are silent.
  const done = base({ matchups: [pm(1, 1, 9, ["p1", "p3"], { p1: 5, p3: 4 }), pm(2, 1, 8, ["p2", "p4"], { p2: 8, p4: 0 })], schedule: [g("CHI", "BUF", "complete"), g("KC", "DAL", "complete")] });
  assert.equal(detect(done, state).events.filter((e) => e.category === "points").length, 0);
});

test("injury: only a change on a rostered player, only to its owner, never on the first look", () => {
  const rp = { 1: ["p1", "p2"], 2: ["p3"] };
  const first = detect(base({ rosterPlayers: rp }), {});
  assert.ok(!first.events.some((e) => e.category === "injury"));
  assert.deepEqual(first.state.injury, { p1: "", p2: "Out", p3: "" });
  const players = { ...base().players, p1: { n: "Pat One", p: "RB", t: "CHI", i: "Questionable" }, p2: { n: "Sam Two", p: "WR", t: "BUF", i: null } };
  const ev = detect(base({ rosterPlayers: rp, players }), first.state).events.filter((e) => e.category === "injury");
  assert.deepEqual(ev.map((e) => e.body), ["Pat One (RB) is now listed questionable.", "Sam Two (WR) is off the injury report."]);
  assert.ok(ev.every((e) => e.audience === "owners" && e.owners[0] === "a"));
  // Same data again: no repeat.
  assert.equal(detect(base({ rosterPlayers: rp, players }), detect(base({ rosterPlayers: rp, players }), first.state).state).events.filter((e) => e.category === "injury").length, 0);
});

test("the new categories are accepted by save", () => {
  const p = parseSave({ ...okSave, categories: ["points", "bigplay", "injury"] });
  assert.ok(p.ok);
});

/* ---------- batch 1: fewer, steadier points alerts ---------- */

const at = (iso: string, p1: number, p3: number) =>
  base({ now: new Date(iso), matchups: [pm(1, 1, p1 + p3, ["p1", "p3"], { p1, p3 }), pm(2, 1, 8, ["p2", "p4"], { p2: 8, p4: 0 })], schedule: live });
const pts = (r: ReturnType<typeof detect>) => r.events.filter((e) => e.category === "points");

test("points: a team gets one update per 3 minutes, and what happened in between arrives together", () => {
  let st = detect(at("2026-12-22T15:00:00Z", 6, 4), {}).state;
  const first = detect(at("2026-12-22T15:01:00Z", 7.5, 4), st);
  assert.equal(pts(first).length, 1);
  st = first.state;
  // Inside the gap: held, and the baseline stays where the last update left it.
  const held1 = detect(at("2026-12-22T15:02:00Z", 7.5, 6), st);
  assert.equal(pts(held1).length, 0);
  assert.deepEqual(held1.state.pts!.byRoster[1], { p1: 7.5, p3: 4 });
  const held2 = detect(at("2026-12-22T15:03:00Z", 7.5, 7), held1.state);
  assert.equal(pts(held2).length, 0);
  // After the gap: one update with the whole gain, not just the last minute's.
  const later = detect(at("2026-12-22T15:05:00Z", 7.5, 7), held2.state);
  assert.equal(pts(later).length, 1);
  assert.equal(pts(later)[0].body, "Lee Three +3.0 (7.0). You lead Bo, 14.5 to 8.0.");
  // And it is not sent again.
  assert.equal(pts(detect(at("2026-12-22T15:06:00Z", 7.5, 7), later.state)).length, 0);
});

test("points: a big play skips the wait", () => {
  const st = detect(at("2026-12-22T15:01:00Z", 7.5, 4), detect(at("2026-12-22T15:00:00Z", 6, 4), {}).state).state;
  const r = detect(at("2026-12-22T15:02:00Z", 22, 4), st);
  assert.equal(pts(r).length, 1);
  assert.ok(r.events.some((e) => e.category === "bigplay"));
});

test("points: a score going down is a correction, not news, and different updates never share a key", () => {
  const st = detect(at("2026-12-22T15:00:00Z", 6, 4), {}).state;
  const down = detect(at("2026-12-22T15:10:00Z", 5, 4), st);
  assert.equal(pts(down).length, 0);
  assert.deepEqual(down.state.pts!.byRoster[1], { p1: 5, p3: 4 }, "baseline moves down quietly");
  // Same team total, different players: the old key (matchup total) would have called these the same update.
  const a = pts(detect(at("2026-12-22T15:10:00Z", 8, 4), st))[0].key;
  const b = pts(detect(at("2026-12-22T15:10:00Z", 6, 6), st))[0].key;
  assert.notEqual(a, b);
});

/* ---------- batch 2: watch list ---------- */

test("watch list: save accepts up to 25 plain ids, drops repeats, and refuses anything else", () => {
  const ok = parseSave({ ...okSave, categories: ["watch"], watch: ["4046", "SF", "4046"] });
  assert.ok(ok.ok);
  if (ok.ok) assert.deepEqual(ok.value.watch, ["4046", "SF"]);
  const none = parseSave(okSave); // older pages send no list
  assert.ok(none.ok);
  if (none.ok) assert.deepEqual(none.value.watch, []);
  assert.equal(parseSave({ ...okSave, watch: Array.from({ length: 26 }, (_, i) => String(i)) }).ok, false);
  assert.equal(parseSave({ ...okSave, watch: Array.from({ length: 25 }, (_, i) => String(i)) }).ok, true);
  assert.equal(parseSave({ ...okSave, watch: ["../etc"] }).ok, false);
  assert.equal(parseSave({ ...okSave, watch: ["a'b"] }).ok, false);
  assert.equal(parseSave({ ...okSave, watch: [4046] }).ok, false);
  assert.equal(parseSave({ ...okSave, watch: "4046" }).ok, false);
  assert.equal(parseSave({ ...okSave, categories: ["watch"] }).ok, true);
});

const wd = (iso: string, p4: number, watched: string[] = ["p4"]) =>
  base({ now: new Date(iso), watched, matchups: [pm(1, 1, 10, ["p1", "p3"], { p1: 6, p3: 4, p4 }), pm(2, 1, 8, ["p2"], { p2: 8 })], schedule: live });
const watchEv = (r: ReturnType<typeof detect>) => r.events.filter((e) => e.category === "watch");

test("watch list: a bench player on any team, with small gains piling up and one alert per 3 minutes", () => {
  let st = detect(wd("2026-12-22T15:00:00Z", 5), {}).state;
  assert.deepEqual(st.watch!.pts, { p4: 5 }, "first look is a baseline");
  const small = detect(wd("2026-12-22T15:01:00Z", 5.5), st);
  assert.equal(watchEv(small).length, 0, "0.5 is under the minimum");
  const enough = detect(wd("2026-12-22T15:02:00Z", 6.5), small.state);
  const ev = watchEv(enough);
  assert.equal(ev.length, 1, "the 0.5 and the 1.0 arrive together");
  assert.equal(ev[0].audience, "watchers");
  assert.deepEqual(ev[0].players, ["p4"]);
  assert.equal(ev[0].body, "Max Four (QB, DAL) added 1.5 points, 6.5 so far, on Ann's team (bench).");
  st = enough.state;
  const held = detect(wd("2026-12-22T15:04:00Z", 8), st);
  assert.equal(watchEv(held).length, 0, "inside the 3 minute gap");
  const after = detect(wd("2026-12-22T15:06:00Z", 8), held.state);
  assert.equal(watchEv(after).length, 1);
  assert.equal(watchEv(after)[0].body.includes("added 3.0 points"), false, "gain is measured from the last alert");
  assert.ok(watchEv(after)[0].body.includes("added 1.5 points, 8.0 so far"));
  // A big play skips the gap.
  const big = watchEv(detect(wd("2026-12-22T15:07:00Z", 22), after.state));
  assert.equal(big.length, 1);
  assert.ok(big[0].title.startsWith("Big play: "));
});

test("watch list: nothing is built for players nobody watches, and finished weeks stay quiet", () => {
  const st = detect(wd("2026-12-22T15:00:00Z", 5), {}).state;
  assert.equal(detect(wd("2026-12-22T15:02:00Z", 30, []), st).state.watch, undefined);
  assert.equal(watchEv(detect(wd("2026-12-22T15:02:00Z", 30, []), st)).length, 0);
  const done = { ...wd("2026-12-22T15:02:00Z", 30), schedule: [g("CHI", "BUF", "complete"), g("KC", "DAL", "complete")] };
  assert.equal(watchEv(detect(done, st)).length, 0);
});

test("watch list: who it reaches", () => {
  const st = detect(wd("2026-12-22T15:00:00Z", 5), {}).state;
  const ev = watchEv(detect(wd("2026-12-22T15:02:00Z", 9), st))[0];
  const sub = { owner_id: "c", categories: ["watch"], mine_only: true, watch: ["p4"] };
  assert.ok(messageFor(ev, sub), "'only my team' does not apply to a watch list");
  assert.equal(messageFor(ev, { ...sub, watch: ["p1"] }), null);
  assert.equal(messageFor(ev, { ...sub, categories: ["finals"] }), null);
  assert.equal(messageFor(ev, { ...sub, watch: [] }), null);
  assert.equal(messageFor(ev, { owner_id: "c", categories: ["watch"], mine_only: false }), null, "no list, no alerts");
});

test("watch list: an owner who gets points updates is not told twice about a starter", () => {
  const st = detect(wd("2026-12-22T15:00:00Z", 5, ["p1"]), {}).state;
  const d = base({ now: new Date("2026-12-22T15:02:00Z"), watched: ["p1"], matchups: [pm(1, 1, 12, ["p1", "p3"], { p1: 8, p3: 4, p4: 5 }), pm(2, 1, 8, ["p2"], { p2: 8 })], schedule: live });
  const ev = watchEv(detect(d, st))[0];
  assert.ok(ev && !ev.body.includes("(bench)"));
  assert.equal(messageFor(ev, { owner_id: "a", categories: ["watch", "points"], mine_only: false, watch: ["p1"] }), null);
  assert.ok(messageFor(ev, { owner_id: "a", categories: ["watch"], mine_only: false, watch: ["p1"] }));
  assert.ok(messageFor(ev, { owner_id: "c", categories: ["watch", "points"], mine_only: false, watch: ["p1"] }), "someone else still gets it");
});

test("watch list: a big play by a watched starter comes through the watch list, not twice", () => {
  const { state } = detect(tick1(), {});
  const d2 = base({ matchups: [pm(1, 1, 24, ["p1", "p3"], { p1: 20, p3: 4 }), pm(2, 1, 8, ["p2", "p4"], { p2: 8, p4: 0 })], schedule: live });
  const big = detect(d2, state).events.find((e) => e.category === "bigplay")!;
  assert.deepEqual(big.players, ["p1"]);
  assert.equal(messageFor(big, { owner_id: "c", categories: ["bigplay", "watch"], mine_only: false, watch: ["p1"] }), null);
  assert.ok(messageFor(big, { owner_id: "c", categories: ["bigplay"], mine_only: false, watch: ["p1"] }), "without the watch type it is still a league big play");
  assert.ok(messageFor(big, { owner_id: "c", categories: ["bigplay", "watch"], mine_only: false, watch: ["p3"] }), "a different watched player does not suppress it");
});

test("watch list: injuries for a watched player who is on no roster, never on the first look", () => {
  const withP5 = (i: string | null) => ({ ...base().players, p5: { n: "Dee Five", p: "WR", t: "NYJ", i } });
  const rp = { 1: ["p1"] };
  const first = detect(base({ watched: ["p5"], rosterPlayers: rp, players: withP5(null) }), {});
  assert.equal(watchEv(first).length, 0);
  assert.equal(first.state.injury!.p5, "");
  const ev = watchEv(detect(base({ watched: ["p5"], rosterPlayers: rp, players: withP5("Out") }), first.state));
  assert.equal(ev.length, 1);
  assert.equal(ev[0].body, "Dee Five (WR) is now listed out.");
  assert.deepEqual(ev[0].owners, []);
  assert.equal(ev[0].url, "/alerts");
  // Unwatched again: dropped from the saved baseline, so a later watch starts fresh instead of reporting old news.
  assert.equal("p5" in detect(base({ watched: [], rosterPlayers: rp, players: withP5("Out") }), first.state).state.injury!, false);
});

/* ---------- batch 3: accuracy ---------- */

test("big plays: the size depends on the position", () => {
  assert.deepEqual(["QB", "RB", "WR", "TE", "K", "DEF", undefined].map(bigPlayAt), [12, 10, 10, 10, 6, 8, 12]);
  const players = { ...base().players, p6: { n: "Kit Six", p: "K", t: "CHI", i: null } };
  const at = (k: number) => base({ players, matchups: [pm(1, 1, 6 + k, ["p1", "p6"], { p1: 6, p6: k }), pm(2, 1, 8, ["p2", "p4"], { p2: 8, p4: 0 })], schedule: live });
  const { state } = detect(at(3), {});
  const kick = detect(at(9.5), state).events.find((e) => e.category === "bigplay")!;
  assert.deepEqual(kick.players, ["p6"], "a 6.5 point jump is a big play for a kicker");
  // The same jump by a running back is not.
  const rb = base({ players, matchups: [pm(1, 1, 12.5, ["p1", "p6"], { p1: 12.5, p6: 3 }), pm(2, 1, 8, ["p2", "p4"], { p2: 8, p4: 0 })], schedule: live });
  const { state: s2 } = detect(at(3), {});
  assert.ok(!detect(rb, s2).events.some((e) => e.category === "bigplay"));
});

test("opponent: a touchdown-sized play by your opponent's starter goes to you, not to them", () => {
    const { state } = detect(tick1(), {});
  const td = base({ matchups: [pm(1, 1, 10, ["p1", "p3"], { p1: 6, p3: 4 }), pm(2, 1, 14.5, ["p2", "p4"], { p2: 14.5, p4: 0 })], schedule: live });
  const ev = detect(td, state).events.filter((e) => e.category === "opponent");
  assert.equal(ev.length, 1);
  assert.deepEqual(ev[0].owners, ["a"]);
  assert.equal(ev[0].audience, "owners");
  assert.equal(ev[0].title, "Bo scored");
  assert.equal(ev[0].body, "Sam Two (WR) +6.5. You trail 10.0 to 14.5.");
  assert.ok(messageFor(ev[0], { owner_id: "a", categories: ["opponent"], mine_only: false }));
  assert.equal(messageFor(ev[0], { owner_id: "b", categories: ["opponent"], mine_only: false }), null);
  // A short gain is not worth a buzz.
  const small = base({ matchups: [pm(1, 1, 10, ["p1", "p3"], { p1: 6, p3: 4 }), pm(2, 1, 13, ["p2", "p4"], { p2: 13, p4: 0 })], schedule: live });
  assert.equal(detect(small, state).events.filter((e) => e.category === "opponent").length, 0);
  // A true big play is already a big-play alert for people who have that on.
  const big = base({ matchups: [pm(1, 1, 10, ["p1", "p3"], { p1: 6, p3: 4 }), pm(2, 1, 22, ["p2", "p4"], { p2: 22, p4: 0 })], schedule: live });
  const bigEv = detect(big, state).events.find((e) => e.category === "opponent")!;
  assert.equal(messageFor(bigEv, { owner_id: "a", categories: ["opponent", "bigplay"], mine_only: false }), null);
  assert.ok(messageFor(bigEv, { owner_id: "a", categories: ["opponent"], mine_only: false }));
});

test("win chance: a rough guess that moves with the score and what is left to play", () => {
  const pend = [g("CHI", "BUF", "pre_game"), g("KC", "DAL", "pre_game")];
  const mk = (a: number, b: number, schedule: NflGame[]) => {
    const d = base({ matchups: [pm(1, 1, a, ["p1", "p3"], {}), pm(2, 1, b, ["p2", "p4"], {})], schedule });
    return winProb(d, d.matchups[0], d.matchups[1]);
  };
  const lead = mk(20, 0, pend);
  assert.ok(lead > 0.7 && lead < 0.9, String(lead));
  assert.equal(mk(100, 90, [g("CHI", "BUF", "complete"), g("KC", "DAL", "complete")]), 1);
  assert.equal(mk(90, 100, [g("CHI", "BUF", "complete"), g("KC", "DAL", "complete")]), 0);
  assert.equal(mk(95, 95, [g("CHI", "BUF", "complete"), g("KC", "DAL", "complete")]), 0.5);
  // The same lead is worth more late than early.
  assert.ok(mk(20, 0, live) > mk(20, 0, pend));
});

const same = ["p1", "p3"];
const sw = (iso: string, a: number, b: number) =>
  base({ now: new Date(iso), matchups: [pm(1, 1, a, same, { p1: a, p3: 0 }), pm(2, 1, b, same, { p1: b, p3: 0 })], schedule: live });
const swingEv = (r: ReturnType<typeof detect>) => r.events.filter((e) => e.category === "swing");

test("lead change: told to both managers, held for 5 minutes after the last one, never on the first look", () => {
  const first = detect(sw("2026-12-22T15:00:00Z", 10, 8), {});
  assert.equal(swingEv(first).length, 0);
  assert.equal(first.state.swing!.byMatchup[1].lead, 1);
  // Inside 2 points is not a new lead, so a see-saw inside it says nothing.
  assert.equal(swingEv(detect(sw("2026-12-22T15:01:00Z", 10, 11), first.state)).length, 0);
  const flip = detect(sw("2026-12-22T15:02:00Z", 10, 14), first.state);
  const ev = swingEv(flip);
  assert.equal(ev.length, 1);
  assert.match(ev[0].key, /^lead:/);
  assert.deepEqual(ev[0].owners.sort(), ["a", "b"]);
  assert.equal(ev[0].perOwner!.a.title, "You lost the lead");
  assert.equal(ev[0].perOwner!.b.title, "You took the lead");
  assert.equal(ev[0].perOwner!.b.body, "You lead Ann, 14.0 to 10.0.");
  // Flips back two minutes later: held, and tried again once the wait is over.
  const back = detect(sw("2026-12-22T15:04:00Z", 20, 14), flip.state);
  const leads = (r: ReturnType<typeof detect>) => swingEv(r).filter((e) => e.key.startsWith("lead:"));
  assert.equal(leads(back).length, 0);
  assert.equal(back.state.swing!.byMatchup[1].lead, 2, "still remembered as b's lead, so it is not lost");
  const later = detect(sw("2026-12-22T15:08:00Z", 20, 14), back.state);
  assert.equal(leads(later).length, 1);
  assert.equal(leads(later)[0].perOwner!.a.title, "You took the lead");
  // Not the first look of a new week, and not once the week is over.
  assert.equal(swingEv(detect({ ...sw("2026-12-22T15:08:00Z", 20, 14), week: 16 }, back.state)).length, 0);
  assert.equal(swingEv(detect({ ...sw("2026-12-22T15:08:00Z", 5, 14), schedule: [g("CHI", "BUF", "complete"), g("KC", "DAL", "complete")] }, back.state)).length, 0);
});

test("win chance swing: becoming the favorite or the underdog, once, with the rough-guess warning", () => {
  const first = detect(sw("2026-12-22T15:00:00Z", 20, 20), {});
  assert.equal(swingEv(first).length, 0);
  const up = detect(sw("2026-12-22T15:01:00Z", 31, 20), first.state);
  const ev = swingEv(up);
  assert.equal(ev.length, 1);
  assert.match(ev[0].key, /^odds:/);
  assert.equal(ev[0].perOwner!.a.title, "You are the favorite");
  assert.equal(ev[0].perOwner!.b.title, "You are the underdog");
  assert.match(ev[0].perOwner!.a.body, /Rough win chance \d+%/);
  assert.match(ev[0].perOwner!.b.body, /A guess from the score/);
  // Same picture a minute later: nothing more.
  assert.equal(swingEv(detect(sw("2026-12-22T15:02:00Z", 31, 20), up.state)).length, 0);
});

test("game-day injury overlay: a faster status counts like the player table, and clears nothing", () => {
  const rp = { 1: ["p1"] };
  const first = detect(base({ rosterPlayers: rp }), {});
  assert.deepEqual(first.state.injury, { p1: "" });
  const ev = detect(base({ rosterPlayers: rp, liveInjury: { p1: "Out" } }), first.state).events.filter((e) => e.category === "injury");
  assert.deepEqual(ev.map((e) => e.body), ["Pat One (RB) is now listed out."]);
  assert.deepEqual(ev[0].owners, ["a"]);
});

test("ESPN feed: matched on team and name, only problems are added, odd input gives nothing", () => {
  assert.equal(normName("Wydett Williams Jr."), "wydett williams");
  assert.equal(normName("D.J. Moore"), "dj moore");
  assert.equal(normName("Amon-Ra St. Brown"), "amon ra st brown");
  const pl = {
    p1: { n: "Pat One", p: "RB", t: "CHI", i: null },
    p3: { n: "Lee Three", p: "TE", t: "KC", i: null },
    p4: { n: "Max Four", p: "QB", t: "DAL", i: null },
    p7: { n: "Pat One", p: "WR", t: "BUF", i: null },
  };
  const report = {
    injuries: [
      { displayName: "Chicago Bears", injuries: [{ status: "Out", athlete: { displayName: "Pat One" } }] },
      { displayName: "Kansas City Chiefs", injuries: [{ status: "Injured Reserve", athlete: { displayName: "Lee Three Jr." } }] },
      { displayName: "Dallas Cowboys", injuries: [{ status: "Active", athlete: { displayName: "Max Four" } }] },
      { displayName: "Buffalo Bills", injuries: [{ status: "Questionable", athlete: { displayName: "Someone Else" } }] },
      { displayName: "Not A Team", injuries: [{ status: "Out", athlete: { displayName: "Pat One" } }] },
    ],
  };
  assert.deepEqual(liveInjuries(report, pl, ["p1", "p3", "p4", "p7"]), { p1: "Out", p3: "IR" });
  assert.deepEqual(liveInjuries(report, pl, ["p3"]), { p3: "IR" }, "players nobody cares about are ignored");
  // Same team and name twice: dropped rather than guessed.
  const twins = { ...pl, p8: { n: "Pat One", p: "TE", t: "CHI", i: null } };
  assert.deepEqual(liveInjuries(report, twins, ["p1", "p8"]), {});
  for (const junk of [null, undefined, 5, "x", {}, { injuries: "no" }, { injuries: [null, { displayName: 5 }] }]) assert.deepEqual(liveInjuries(junk, pl, ["p1"]), {});
});

/* ---------- batch 4: delivery and reliability ---------- */

test("league news level and summaries: saved as given, old pages keep the old behavior", () => {
  const none = parseSave(okSave);
  assert.ok(none.ok);
  if (none.ok) assert.deepEqual([none.value.leagueLevel, none.value.digest], ["all", false]);
  const set = parseSave({ ...okSave, leagueLevel: "big", digest: true });
  assert.ok(set.ok);
  if (set.ok) assert.deepEqual([set.value.leagueLevel, set.value.digest], ["big", true]);
  assert.equal(parseSave({ ...okSave, leagueLevel: "some" }).ok, false);
  assert.equal(parseSave({ ...okSave, leagueLevel: null }).ok, false);
  assert.equal(parseSave({ ...okSave, digest: "yes" }).ok, false);
});

test("big stuff only: other teams' waiver claims, recaps and close games are left out, trades and your own team's are not", () => {
  const { events } = detect(
    base({
      transactions: [
        { transaction_id: "t1", type: "trade", status: "complete", roster_ids: [1, 2], adds: { p1: 1, p2: 2 }, drops: { p1: 2, p2: 1 } },
        { transaction_id: "t2", type: "waiver", status: "complete", roster_ids: [3], adds: { p3: 3 }, drops: null },
      ],
      siteLatestWeek: 15,
      matchups: [m(1, 1, 100, ["p1", "p3"]), m(2, 1, 95, ["p2", "p4"])],
      schedule: [g("CHI", "BUF", "complete"), g("KC", "DAL", "in_game")],
    }),
    {},
  );
  const by = (k: string) => events.find((e) => e.key.startsWith(k))!;
  const trade = by("tx:t1"), waiver = by("tx:t2"), recap = by("recap:"), close = by("close:");
  assert.deepEqual([trade.minor, waiver.minor, recap.minor, close.minor], [undefined, true, true, true]);
  const big = (owner: string | null) => ({ owner_id: owner, categories: ["moves", "recap", "close"], mine_only: false, league_level: "big" as const });
  assert.ok(messageFor(trade, big("d")), "a trade is always news");
  assert.equal(messageFor(waiver, big("d")), null);
  assert.equal(messageFor(recap, big("d")), null);
  assert.equal(messageFor(close, big("d")), null);
  assert.ok(messageFor(waiver, big("c")), "your own claim");
  assert.ok(messageFor(close, big("a")), "your own close game");
  const all = { owner_id: "d", categories: ["moves", "recap", "close"], mine_only: false, league_level: "all" as const };
  assert.ok(messageFor(waiver, all) && messageFor(recap, all) && messageFor(close, all));
  assert.ok(messageFor(waiver, { owner_id: "d", categories: ["moves"], mine_only: false }), "a device from before this setting keeps getting everything");
});

test("quiet-hour summary: only news that keeps, three lines and a count, and a mute that expires", () => {
  const ev = (ttl?: number): Pick<AlertEvent, "ttl"> => ({ ttl });
  assert.deepEqual([ev(undefined), ev(6 * 3600), ev(3 * 3600), ev(900), ev(600)].map(queueable), [true, true, false, false, false]);
  assert.deepEqual(digestMessage([{ title: "Trade done", body: "Ann gets Pat One." }]), { title: "While you were away: 1 update", body: "Trade done: Ann gets Pat One.", url: "/whats-new" });
  const five = Array.from({ length: 5 }, (_, i) => ({ title: `T${i}`, body: "x".repeat(200) }));
  const d = digestMessage(five);
  assert.equal(d.title, "While you were away: 5 updates");
  const lines = d.body.split("\n");
  assert.equal(lines.length, 4);
  assert.equal(lines[3], "and 2 more");
  assert.ok(lines.slice(0, 3).every((l) => l.length <= 110 && l.endsWith("…")));
  const now = new Date("2026-12-22T15:00:00Z");
  assert.equal(isMuted({ muted_until: "2026-12-22T15:00:01Z" }, now), true);
  assert.equal(isMuted({ muted_until: new Date("2026-12-22T14:59:59Z") }, now), false);
  assert.equal(isMuted({ muted_until: null }, now), false);
  assert.equal(isMuted({}, now), false);
});

test("rollover: records match what is already seeded, ids are swapped in place, SQL is quoted", () => {
  const snap = JSON.parse(fs.readFileSync(new URL("../data/snapshot.json", import.meta.url), "utf8"));
  const rec = computeRecords(snap, { season: "2026", week: 14 });
  assert.deepEqual([rec.high.points, rec.high.season, rec.high.week], [194.72, "2024", 14]);
  assert.deepEqual([rec.low.points, rec.low.name, rec.low.season, rec.low.week], [47.76, "Clarky24", "2022", 14]);
  assert.deepEqual([rec.margin.points, rec.margin.name, rec.margin.other, rec.margin.season, rec.margin.week], [100.72, "joeyguiliano", "owenstahl16", "2022", 7]);
  // A week that has not been played (all zeros) never counts, and a later week can only move the marks up.
  const later = computeRecords(snap, { season: "2026", week: 15 });
  assert.ok(later.high.points >= rec.high.points && later.low.points <= rec.low.points && later.margin.points >= rec.margin.points);

  const src = 'const LEAGUE_ID = "1387654482015293440"; // the 2026 Sleeper league; change this when next season\'s league is created\nconst X = "9999999999";\n';
  const out = swapLeagueId(src, "LEAGUE_ID", "1500000000000000001", "2027");
  assert.equal(out, 'const LEAGUE_ID = "1500000000000000001"; // the 2027 Sleeper league; change this when next season\'s league is created\nconst X = "9999999999";\n');
  assert.throws(() => swapLeagueId(src, "NOPE", "1"), /exactly one/);
  assert.throws(() => swapLeagueId(src + src, "LEAGUE_ID", "1"), /exactly one/);

  const sql = rolloverSql({ high: { points: 1, name: "O'Brien", season: "2026", week: 1 } }, "Test (2027)");
  assert.match(sql, /delete from alerts\.state where key in \('meta', 'pts', 'watch', 'swing', 'injury', 'liveInj', 'recapWeek', 'baseline', 'site'\);/);
  assert.match(sql, /O''Brien/);
  assert.ok(!/'players'/.test(sql), "the player table is kept");
});

test("alerts about a player's big play open that player's replay", () => {
  const { state } = detect(tick1(), {});
  const d2 = base({ matchups: [pm(1, 1, 24, ["p1", "p3"], { p1: 20, p3: 4 }), pm(2, 1, 22, ["p2", "p4"], { p2: 22, p4: 0 })], schedule: live });
  const evs = detect(d2, state).events;
  assert.equal(evs.find((e) => e.category === "bigplay" && e.players?.[0] === "p1")!.url, "/big-plays?player=p1&season=2026&week=15");
  assert.equal(evs.find((e) => e.category === "opponent" && e.owners[0] === "a")!.url, "/big-plays?player=p2&season=2026&week=15");
  assert.equal(evs.find((e) => e.category === "points")!.url, "/live", "a points update covers several players, so it stays on /live");
  const w = detect(wd("2026-12-22T15:02:00Z", 22), detect(wd("2026-12-22T15:00:00Z", 5), {}).state).events.find((e) => e.category === "watch")!;
  assert.equal(w.url, "/big-plays?player=p4&season=2026&week=15");
});

test("a failed push is tried again only when another try can help, and never waits long", () => {
  assert.ok(PUSH_TRIES >= 2);
  for (const code of [undefined, 429, 500, 502, 503]) assert.equal(pushRetryable(code), true, String(code));
  for (const code of [400, 401, 403, 404, 410, 413]) assert.equal(pushRetryable(code), false, String(code)); // 404 and 410: the device is gone
  assert.equal(pushRetryDelayMs(undefined), 1000);
  assert.equal(pushRetryDelayMs("2"), 2000);
  assert.equal(pushRetryDelayMs("120"), 3000); // capped so the every-minute check is not held up
  assert.equal(pushRetryDelayMs("Wed, 21 Oct 2026 07:28:00 GMT"), 1000);
  assert.equal(pushRetryDelayMs("0"), 1000);
});
