// Run: node --test tests/consequence.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { matchupStory, points, pointsBreakdown, sumLines, verdict, verdictText } from "../lib/consequence.ts";
import { clipSearchUrl, officialClipUrl, youtubeId } from "../lib/clips.ts";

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

test("the points breakdown lists each part of the score and adds up to the total", () => {
  const s = { rec: 1, rec_yd: 0.1, rec_td: 6, rec_40p: 2, rec_td_50p: 2, pass_yd: 0.04, pass_td: 4 };
  const b = pointsBreakdown(s, { type: "pass", yards: 60, td: true });
  assert.deepEqual(b.target.map((l) => [l.label, l.pts]), [
    ["Reception", 1],
    ["60 receiving yards at 0.1 a yard", 6],
    ["Bonus for a 40+ yard catch", 2],
    ["Receiving touchdown", 6],
    ["Bonus for a 50+ yard touchdown", 2],
  ]);
  assert.equal(sumLines(b.target), 17);
  assert.deepEqual(b.qb!.map((l) => l.pts), [2.4, 4]);
  assert.equal(points(s, { type: "pass", yards: 60, td: true }).target, sumLines(b.target), "the total is the sum of the lines");
  // Settings worth nothing in this league leave no line.
  assert.deepEqual(pointsBreakdown({ rush_yd: 0.1 }, { type: "run", yards: 45, td: false }).target, [{ label: "45 rushing yards at 0.1 a yard", pts: 4.5 }]);
  assert.equal(pointsBreakdown({}, { type: "run", yards: 45, td: true }).qb, null);
});

const story = (o: Partial<Parameters<typeof matchupStory>[0]> = {}) => matchupStory({ player: "Pierce", team: "Mixon Match", opp: "Team Eliapis", started: true, pts: 11.5, myScore: 117.34, oppScore: 117.3, ...o });

test("the matchup story says what the play did to the result, with the real numbers", () => {
  const won = story();
  assert.match(won[0], /worth about 11.5 points, 10% of the 117.34/);
  assert.match(won[1], /Without this play they would have scored 105.84 and lost/);
  assert.match(won[1], /cost Team Eliapis the win/);
  assert.match(story({ myScore: 150, oppScore: 100 })[1], /a cushion, not the difference: they would have won by 38.5 without it/);
  assert.match(story({ myScore: 100, oppScore: 105 })[1], /still lost .* 5 short; without it the gap would have been 16.5/);
  assert.match(story({ started: false, myScore: 100, oppScore: 105, pts: 9 })[1], /would have turned the loss into a win by 4/);
  assert.match(story({ started: false, myScore: 100, oppScore: 130, pts: 9 })[1], /21 short/);
  assert.match(story({ started: false, myScore: 130, oppScore: 100 })[1], /cost nothing/);
  assert.match(story({ myScore: 100, oppScore: 100 })[1], /tie/);
  assert.match(story({ started: false })[0], /sat on Mixon Match's bench/);
  assert.match(story({ opp: null })[1], /their opponent/);
});

test("only official video links are kept: nfl.com videos and YouTube", () => {
  assert.equal(officialClipUrl("https://www.nfl.com/videos/can-t-miss-play-60-yard-td-richardson-releases-absolute-dime-downfield-to-pierce"), "https://www.nfl.com/videos/can-t-miss-play-60-yard-td-richardson-releases-absolute-dime-downfield-to-pierce");
  assert.ok(officialClipUrl("https://nfl.com/videos/some-clip"));
  assert.ok(officialClipUrl("https://youtu.be/dQw4w9WgXcQ"));
  for (const bad of ["http://www.nfl.com/videos/x", "https://www.nfl.com/news/x", "https://www.nfl.com.evil.com/videos/x", "https://evil.com/videos/x", "https://www.nfl.com/videos/", "https://www.nfl.com/videos/x?next=//evil.com", "javascript:alert(1)", "", null]) assert.equal(officialClipUrl(bad), null, String(bad));
});

test("every saved clip link is a real play and an official link, and none is used twice", async () => {
  const fs = await import("node:fs");
  const clips = JSON.parse(fs.readFileSync(new URL("../data/clips.json", import.meta.url), "utf8")) as Record<string, string>;
  const ids = new Set((JSON.parse(fs.readFileSync(new URL("../data/bigplays.json", import.meta.url), "utf8")) as { plays: { id: string }[] }).plays.map((p) => p.id));
  const urls = Object.values(clips);
  assert.ok(urls.length > 0);
  for (const [id, url] of Object.entries(clips)) {
    assert.ok(ids.has(id), `${id} is not a play in the data`);
    assert.ok(officialClipUrl(url), `${id} has a link that is not official: ${url}`);
  }
  assert.equal(new Set(urls).size, urls.length, "one video should not be linked to two plays");
});
