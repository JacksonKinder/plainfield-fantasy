// Run: node --test tests/consequence.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { points, verdict, verdictText } from "../lib/consequence.ts";
import { clipSearchUrl, youtubeId } from "../lib/clips.ts";

test("a starter's play won the matchup when the win margin was no bigger than the play", () => {
  assert.deepEqual(verdict({ started: true, pts: 12.4, myScore: 101.2, oppScore: 95.0 }), { kind: "decided", swing: 6.2, margin: 6.2 });
  assert.equal(verdict({ started: true, pts: 6.2, myScore: 101.2, oppScore: 95.0 })?.kind, "decided", "exactly the margin: without it they would have tied, not won");
  assert.equal(verdict({ started: true, pts: 6.1, myScore: 101.2, oppScore: 95.0 }), null, "a smaller play did not decide it");
  assert.equal(verdict({ started: true, pts: 30, myScore: 90, oppScore: 100 }), null, "a play on a team that lost did not win anything");
  assert.equal(verdict({ started: true, pts: 30, myScore: 100, oppScore: 100 }), null, "ties are never counted");
});

test("a bench player's play matters only when his team lost by less than it was worth", () => {
  assert.deepEqual(verdict({ started: false, pts: 14, myScore: 90, oppScore: 100 }), { kind: "bench", swing: 4, margin: 10 });
  assert.equal(verdict({ started: false, pts: 10, myScore: 90, oppScore: 100 }), null, "equal to the gap is not enough to flip it");
  assert.equal(verdict({ started: false, pts: 14, myScore: 100, oppScore: 90 }), null, "a team that won anyway lost nothing");
});

test("the one-line explanation names the team, the opponent and the margin", () => {
  const won = verdictText({ kind: "decided", swing: 1, margin: 5 }, { team: "Ann FC", opp: "Bo United", player: "Diggs", pts: 6 });
  assert.match(won, /Ann FC beat Bo United by 5/);
  assert.match(won, /would have lost/);
  const bench = verdictText({ kind: "bench", swing: 2, margin: 8 }, { team: "Ann FC", opp: null, player: "Diggs", pts: 10 });
  assert.match(bench, /lost to their opponent by 8 with Diggs on the bench/);
});

test("fantasy points use the league's own scoring", () => {
  const s = { rec: 1, rec_yd: 0.1, rec_td: 6, rec_40p: 2, rec_td_50p: 2, rush_yd: 0.1, rush_td: 6, pass_yd: 0.04, pass_td: 4 };
  assert.deepEqual(points(s, { type: "pass", yards: 60, td: true }), { target: 1 + 6 + 2 + 6 + 2, qb: 2.4 + 4 });
  assert.deepEqual(points(s, { type: "run", yards: 45, td: false }), { target: 4.5, qb: null });
  assert.deepEqual(points({}, { type: "pass", yards: 60, td: true }), { target: 0, qb: 0 }, "no scoring settings, no points");
});

test("clip links: a search for the official highlight, and only real YouTube ids", () => {
  const url = clipSearchUrl({ yards: 98, td: true, off: "TEN", def: "MIN", season: 2024, week: 11, post: false, target: { name: "N.Westbrook-Ikhine" } });
  assert.ok(url.startsWith("https://www.youtube.com/results?search_query="));
  assert.match(decodeURIComponent(url), /Westbrook-Ikhine 98 yard touchdown TEN MIN 2024 week 11 NFL highlights/);
  assert.equal(youtubeId("https://www.youtube.com/watch?v=dQw4w9WgXcQ"), "dQw4w9WgXcQ");
  assert.equal(youtubeId("https://youtu.be/dQw4w9WgXcQ?t=5"), "dQw4w9WgXcQ");
  assert.equal(youtubeId("https://www.youtube.com/embed/dQw4w9WgXcQ"), "dQw4w9WgXcQ");
  for (const bad of ["http://www.youtube.com/watch?v=dQw4w9WgXcQ", "https://evil.com/watch?v=dQw4w9WgXcQ", "https://www.youtube.com/watch?v=short", "javascript:alert(1)", "", null, 5]) assert.equal(youtubeId(bad), null, String(bad));
});
