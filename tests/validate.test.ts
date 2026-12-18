// Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
// @ts-expect-error plain JS module
import { validateNfl, validateSnapshot } from "../scripts/validate-data.mjs";

const good = () => ({
  generatedAt: "2026-12-18T02:15:36.638Z",
  players: { a: {} },
  seasons: [{ league: { season: "2026", total_rosters: 2 }, users: [{}, {}], rosters: [{}, {}], matchups: { 1: [{ roster_id: 1, points: 101.5 }, { roster_id: 2, points: 98 }] } }],
});

test("the real saved data passes", () => {
  assert.deepEqual(validateSnapshot(JSON.parse(fs.readFileSync("data/snapshot.json", "utf8"))), []);
  assert.deepEqual(validateNfl(JSON.parse(fs.readFileSync("data/nfl.json", "utf8"))), []);
});

test("a good snapshot passes and common bad downloads fail", () => {
  assert.deepEqual(validateSnapshot(good()), []);
  assert.ok(validateSnapshot({}).length);
  assert.ok(validateSnapshot({ ...good(), seasons: [] }).length);
  const missing = good();
  missing.seasons[0].rosters = [{}];
  assert.match(validateSnapshot(missing).join(), /1 rosters, league says 2/);
  const nan = good();
  nan.seasons[0].matchups[1][0].points = Number.NaN;
  assert.match(validateSnapshot(nan).join(), /points/);
  const huge = good();
  huge.seasons[0].matchups[1][0].points = 9999;
  assert.ok(validateSnapshot(huge).length);
});

test("losing a season against the last good snapshot fails", () => {
  const prev = good();
  prev.seasons.push({ ...prev.seasons[0], league: { season: "2025", total_rosters: 2 } });
  assert.match(validateSnapshot(good(), prev).join(), /seasons went from 2 to 1/);
});
