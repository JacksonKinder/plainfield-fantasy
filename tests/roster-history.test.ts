// Run: npm test. Checks that every roster timeline adds up against the league's games and its own week-to-week rosters.
import { test } from "node:test";
import assert from "node:assert/strict";
import { getModel } from "../lib/league.ts";
import { rosterHistory, rosterHistoryParams, type HistoryFrame } from "../lib/roster-history.ts";

const m = getModel();
const all = rosterHistoryParams().map(({ id, year }) => rosterHistory(id, Number(year)));
const playersOf = (f: HistoryFrame) => (f.week === 0 ? f.picks.map((p) => p.pid) : [...f.lineup.flatMap((x) => (x.pid ? [x.pid] : [])), ...f.bench.map((x) => x.pid)]);

test("every week's score is the team's score in that game", () => {
  for (const h of all) {
    for (const f of h.frames.slice(1)) {
      const g = m.games.find((x) => x.season === h.year && x.week === f.week && (x.a.ownerId === h.ownerId || x.b.ownerId === h.ownerId));
      assert.ok(g, `${h.year} ${h.ownerId} week ${f.week} has no game`);
      const me = g.a.ownerId === h.ownerId ? g.a : g.b;
      assert.equal(f.result?.pts, me.points, `${h.year} ${h.teamName} week ${f.week}`);
      assert.equal(f.result?.oppPts, (me === g.a ? g.b : g.a).points);
      const starters = f.lineup.reduce((a, x) => a + x.pts, 0);
      assert.ok(Math.abs(starters - me.points) < 0.011, `${h.year} ${h.teamName} week ${f.week}: starters add to ${starters}, game says ${me.points}`);
    }
    const played = m.games.filter((x) => x.season === h.year && (x.a.ownerId === h.ownerId || x.b.ownerId === h.ownerId)).length;
    assert.equal(h.frames.length - 1, played, `${h.year} ${h.teamName} is missing a game`);
  }
});

test("each frame is the one before plus arrivals minus departures", () => {
  for (const h of all) {
    for (let k = 1; k < h.frames.length; k++) {
      const before = playersOf(h.frames[k - 1]);
      const f = h.frames[k];
      const next = new Set([...before.filter((p) => !f.left.includes(p)), ...f.arrived]);
      assert.deepEqual([...next].sort(), [...playersOf(f)].sort(), `${h.year} ${h.teamName} week ${f.week}`);
      assert.equal(next.size, before.length - f.left.length + f.arrived.length, `${h.year} ${h.teamName} week ${f.week} counts a player twice`);
    }
  }
});

test("the 2023 champion's timeline ends with a championship win", () => {
  const champ = m.seasons.find((s) => s.year === 2023)!.teams.find((t) => t.finish === 1)!;
  const h = all.find((x) => x.year === 2023 && x.ownerId === champ.ownerId)!;
  const end = h.frames.at(-1)!;
  assert.equal(end.label, "Championship");
  assert.equal(end.result?.outcome, "W");
  assert.equal(h.finish, "Champion");
});
