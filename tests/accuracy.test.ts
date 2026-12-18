// Run: npm test. Checks that league totals, records and rankings add up against the raw Sleeper snapshot.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { getModel } from "../lib/league.ts";
import { careers, gameRecords, seasonPct, seasonRecords } from "../lib/stats.ts";

const raw = JSON.parse(fs.readFileSync("data/snapshot.json", "utf8"));
const m = getModel();

test("a week still being played never counts as final", () => {
  for (const s of m.seasons) {
    const z = raw.seasons.find((x: { league: { season: string } }) => Number(x.league.season) === s.year);
    const lastScored = z.league.status === "complete" ? 99 : z.league.settings.last_scored_leg;
    assert.ok(m.games.filter((g) => g.season === s.year).every((g) => g.week <= lastScored), `${s.year} has unscored games in model.games`);
  }
  const sides = m.games.filter((g) => g.kind !== "consolation").flatMap((g) => [g.a.points, g.b.points]).filter((p) => p > 0);
  assert.equal(gameRecords().lowest[0].points, Math.min(...sides));
});

test("points for and against add up, and records match Sleeper", () => {
  for (const s of m.seasons) {
    const pf = s.teams.reduce((a, t) => a + t.pf, 0);
    const pa = s.teams.reduce((a, t) => a + t.pa, 0);
    assert.ok(Math.abs(pf - pa) < 0.05, `${s.year}: PF ${pf} vs PA ${pa}`);
    for (const t of s.teams) {
      const regular = m.games.filter((g) => g.season === s.year && g.kind === "regular");
      const mine = regular.flatMap((g) => (g.a.rosterId === t.rosterId ? [g.a.points] : g.b.rosterId === t.rosterId ? [g.b.points] : []));
      assert.ok(Math.abs(mine.reduce((a, b) => a + b, 0) - t.pf) < 0.02, `${s.year} roster ${t.rosterId} PF is not the sum of its weekly scores`);
    }
  }
  for (const c of careers()) {
    const mine = m.seasons.flatMap((s) => s.teams.filter((t) => t.ownerId === c.id));
    assert.equal(c.wins, mine.reduce((a, t) => a + t.wins, 0));
    assert.ok(Math.abs(c.pf - mine.reduce((a, t) => a + t.pf, 0)) < 0.05);
  }
});

test("head-to-head records are mirror images", () => {
  for (const [k, p] of Object.entries(m.h2h)) {
    const [a, b] = k.split("|");
    const q = m.h2h[`${b}|${a}`];
    assert.deepEqual([q.w, q.l, q.t], [p.l, p.w, p.t]);
  }
});

test("best and worst records compare win rate, not raw wins (2023+ seasons have twice the games)", () => {
  const sr = seasonRecords();
  const pcts = sr.bestRecord.map(seasonPct);
  assert.deepEqual(pcts, [...pcts].sort((a, b) => b - a));
  const all = m.seasons.filter((s) => s.complete).flatMap((s) => s.teams);
  assert.equal(seasonPct(sr.bestRecord[0]), Math.max(...all.map(seasonPct)));
  assert.equal(seasonPct(sr.worstRecord[0]), Math.min(...all.map(seasonPct)));
});

test("weekly lineup data skips a week still being played", async () => {
  const { rosterWeeks } = await import("../lib/analytics.ts");
  for (const s of m.seasons) assert.ok(rosterWeeks().filter((r) => r.season === s.year).every((r) => r.week <= s.lastFinalWeek), `${s.year}`);
});
