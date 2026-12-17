// Run: node --test tests/
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { detect, inQuiet, messageFor, parseKey, parseSave, validEndpoint, type LeagueData, type Matchup, type NflGame } from "../supabase/functions/alerts/logic.ts";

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
  assert.equal(ev[0].key, "pts:2026:15:1:11.50");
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
