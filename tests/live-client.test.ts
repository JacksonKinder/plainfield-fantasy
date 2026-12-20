// Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { GAME_DAY_MS, LIVE_MS, QUIET_MS, freshUrl, paceMs } from "../lib/live-client.ts";

// Sunday December 20, 2026, 11:40 Eastern.
const sunday = new Date("2026-12-20T16:40:00Z");
const games = (status: string) => [
  { week: 15, date: "2026-12-19", status: "complete" },
  { week: 15, date: "2026-12-20", status },
  { week: 15, date: "2026-12-21", status: "pre_game" },
];

test("scores are read every 30 seconds while any game this week is being played", () => {
  assert.equal(paceMs(games("in_game"), 15, sunday), LIVE_MS);
  assert.equal(paceMs(games("in_progress"), 15, sunday), LIVE_MS); // whatever Sleeper calls a game under way
});

test("every minute on a day with games still to come, every 5 minutes when nothing is on", () => {
  assert.equal(paceMs(games("pre_game"), 15, sunday), GAME_DAY_MS);
  const tuesday = new Date("2026-12-22T17:00:00Z");
  assert.equal(paceMs(games("complete"), 15, tuesday), QUIET_MS);
});

test("a holiday game day outside the usual hours is still a game day (Christmas, a Friday)", () => {
  const christmas = new Date("2026-12-25T18:00:00Z");
  assert.equal(paceMs([{ week: 17, date: "2026-12-25", status: "pre_game" }], 17, christmas), GAME_DAY_MS);
});

test("without a schedule it falls back to the usual game-day hours", () => {
  assert.equal(paceMs(null, 15, sunday), GAME_DAY_MS);
  assert.equal(paceMs(null, 15, new Date("2026-12-22T17:00:00Z")), QUIET_MS);
});

test("each 10 seconds gets its own address, so Sleeper's CDN cannot hand back a minute-old copy", () => {
  const t = Date.parse("2026-12-20T16:40:03Z");
  assert.equal(freshUrl("https://api.sleeper.app/v1/state/nfl", t), freshUrl("https://api.sleeper.app/v1/state/nfl", t + 5_000));
  assert.notEqual(freshUrl("https://api.sleeper.app/v1/state/nfl", t), freshUrl("https://api.sleeper.app/v1/state/nfl", t + 10_000));
  assert.match(freshUrl("https://x.test/a?b=1", t), /^https:\/\/x\.test\/a\?b=1&t=\d+$/);
});
