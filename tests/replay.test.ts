// Run: node --test tests/replay.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { along, buildReplay, FIELD_X, FIELD_Y, seeded, surname, type ReplayPlay } from "../lib/replay.ts";
import { toPlay, BIG_MIN, TD_MIN } from "../scripts/fetch-bigplays.mjs";

const pass = (o: Partial<ReplayPlay> = {}): ReplayPlay => ({ type: "pass", yl: 75, yards: 52, td: false, air: 30, passLoc: "left", runLoc: null, runGap: null, shotgun: true, qb: { name: "J.Allen" }, target: { name: "S.Diggs" }, id: "g:1", ...o });
const run = (o: Partial<ReplayPlay> = {}): ReplayPlay => ({ type: "run", yl: 60, yards: 45, td: false, air: null, passLoc: null, runLoc: "right", runGap: "tackle", shotgun: false, qb: null, target: { name: "D.Henry" }, id: "g:2", ...o });
const carrier = (r: ReturnType<typeof buildReplay>, t: number) => r.frame(t).dots.find((d) => d.carrier)!;

test("the carrier finishes where the play says: the spot plus the gain, or the end zone", () => {
  for (const p of [pass(), run(), pass({ yl: 40, yards: 40, td: true }), run({ yl: 90, yards: 90, td: true })]) {
    const r = buildReplay(p);
    const end = carrier(r, r.duration);
    if (p.td) assert.ok(end.x > 110, `td ends in the end zone, got ${end.x}`);
    else assert.ok(Math.abs(end.x - (110 - p.yl + p.yards)) < 0.6, `ends at the spot plus the gain, got ${end.x}`);
    assert.equal(r.frame(r.duration).scored, p.td);
    assert.equal(r.frame(0).scored, false);
  }
});

test("everyone starts lined up with the offense on the left of the defense, and nothing moves before the snap", () => {
  const r = buildReplay(pass());
  const f0 = r.frame(0);
  const offMax = Math.max(...f0.dots.filter((d) => d.side === "off").map((d) => d.x));
  const defMin = Math.min(...f0.dots.filter((d) => d.side === "def").map((d) => d.x));
  assert.ok(offMax <= r.los && defMin >= r.los, "offense behind the line, defense in front");
  assert.equal(f0.dots.length, 22);
  assert.deepEqual(r.frame(0.5).dots, f0.dots);
  assert.equal(f0.phase, "set");
});

test("a pass is in the air for a while and is caught where the air yards say; a run has no flight", () => {
  const r = buildReplay(pass({ air: 25 }));
  assert.ok(Math.abs(r.catchX - (r.los + 25)) < 0.01);
  const phases = new Set<string>();
  for (let t = 0; t < r.duration; t += 0.05) phases.add(r.frame(t).phase);
  assert.deepEqual([...phases].sort(), ["air", "done", "run", "set", "snap"]);
  const air = r.frame(0.9 + 1.1 + 0.2);
  assert.ok(air.ball.lift > 0, "the ball is up in the air");
  const rr = buildReplay(run());
  const ph = new Set<string>();
  for (let t = 0; t < rr.duration; t += 0.05) ph.add(rr.frame(t).phase);
  assert.ok(!ph.has("air"));
});

test("after the catch the carrier only moves forward, and the same play always draws the same way", () => {
  const r = buildReplay(pass());
  let last = -Infinity;
  for (let t = r.catchX > 0 ? 3.2 : 0; t <= r.duration; t += 0.1) {
    const x = carrier(r, t).x;
    assert.ok(x >= last - 1e-9, "no backward steps");
    last = x;
  }
  assert.deepEqual(buildReplay(pass()).frame(3).dots, buildReplay(pass()).frame(3).dots);
  assert.notDeepEqual(buildReplay(pass({ id: "g:99" })).frame(0).dots, buildReplay(pass({ id: "g:1" })).frame(0).dots);
});

test("helpers: point along a path, stable numbers, names", () => {
  assert.deepEqual(along([{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }], 0.5), { x: 10, y: 0 });
  assert.deepEqual(along([{ x: 0, y: 0 }, { x: 10, y: 0 }], 2), { x: 10, y: 0 });
  assert.equal(seeded("a", 1), seeded("a", 1));
  assert.notEqual(seeded("a", 1), seeded("a", 2));
  assert.equal(surname("J.Allen"), "Allen");
  assert.equal(surname("J.Smith-Njigba"), "Smith-Njigba");
  assert.equal(surname(null), "");
});

test("every real big play in the data animates without errors, stays near the field and ends in a sensible place", () => {
  const { plays } = JSON.parse(fs.readFileSync(new URL("../data/bigplays.json", import.meta.url), "utf8"));
  assert.ok(plays.length > 1000);
  for (const p of plays) {
    const r = buildReplay(p);
    assert.ok(r.duration > 2 && r.duration < 14, `duration ${r.duration} for ${p.id}`);
    for (const t of [0, r.duration * 0.25, r.duration * 0.5, r.duration * 0.75, r.duration]) {
      const f = r.frame(t);
      assert.equal(f.dots.length, 22);
      for (const d of f.dots) {
        assert.ok(Number.isFinite(d.x) && Number.isFinite(d.y), `finite dot in ${p.id}`);
        assert.ok(d.x > -4 && d.x < FIELD_X + 4 && d.y > -4 && d.y < FIELD_Y + 4, `dot on the field in ${p.id}: ${d.x},${d.y}`);
      }
      assert.ok(Number.isFinite(f.ball.x) && Number.isFinite(f.ball.y));
    }
    const end = r.frame(r.duration).dots.find((d) => d.carrier)!;
    if (p.td) assert.ok(end.x >= 110, `${p.id} td should end in the end zone`);
    else assert.ok(end.x <= 110, `${p.id} should end short of the goal line`);
  }
});

test("play-by-play rows: only big, completed passes and runs are kept", () => {
  const row = (o: Record<string, string>) => ({ game_id: "g", play_id: "1", season: "2026", week: "1", season_type: "REG", play_type: "pass", yards_gained: "45", complete_pass: "1", touchdown: "0", two_point_attempt: "0", ...o });
  assert.ok(toPlay(row({})));
  assert.equal(toPlay(row({ yards_gained: String(BIG_MIN - 1) })), null);
  assert.ok(toPlay(row({ yards_gained: String(TD_MIN), touchdown: "1" })), "a long touchdown counts");
  assert.equal(toPlay(row({ complete_pass: "0" })), null, "incomplete");
  assert.equal(toPlay(row({ play_type: "punt" })), null);
  assert.equal(toPlay(row({ two_point_attempt: "1" })), null);
  assert.equal(toPlay(row({ yards_gained: "NA" })), null);
});
