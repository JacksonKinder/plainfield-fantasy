// Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
// @ts-expect-error plain JS module
import { MAX_MIN, minutesSince } from "../scripts/check-alerts.mjs";

test("the stalled-alerts check counts whole minutes and treats a missing time as stalled", () => {
  const now = Date.parse("2026-12-20T17:00:00Z");
  assert.equal(minutesSince("2026-12-20T16:59:31Z", now), 0);
  assert.equal(minutesSince("2026-12-20T16:49:00Z", now), 11);
  assert.ok(minutesSince("2026-12-20T16:49:00Z", now)! > MAX_MIN);
  assert.equal(minutesSince(null, now), null);
  assert.equal(minutesSince("not a date", now), null);
});
