// Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { checkGateCookie, clearMisses, GATE_MAX_AGE, isLockedOut, makeGateCookie, recordMiss } from "../lib/gate.ts";

test("a fresh cookie is accepted and each login gets a different one", () => {
  const a = makeGateCookie("hunter2");
  const b = makeGateCookie("hunter2");
  assert.notEqual(a, b);
  assert.ok(checkGateCookie("hunter2", a));
  assert.ok(checkGateCookie("hunter2", b));
});

test("a cookie made with another password, a tampered one, or a missing one is rejected", () => {
  const c = makeGateCookie("hunter2");
  assert.equal(checkGateCookie("other", c), false);
  assert.equal(checkGateCookie("hunter2", c.slice(0, -1) + (c.endsWith("0") ? "1" : "0")), false);
  assert.equal(checkGateCookie("hunter2", undefined), false);
  assert.equal(checkGateCookie("hunter2", "garbage"), false);
});

test("a cookie stops working after it expires, and the old fixed-hash cookie format is dead", () => {
  const now = Date.now();
  const c = makeGateCookie("hunter2", now);
  assert.ok(checkGateCookie("hunter2", c, now + (GATE_MAX_AGE - 5) * 1000));
  assert.equal(checkGateCookie("hunter2", c, now + (GATE_MAX_AGE + 5) * 1000), false);
  assert.equal(checkGateCookie("hunter2", "a".repeat(64)), false);
});

test("six wrong passwords lock a visitor out for ten minutes, a correct one clears the count", () => {
  const t = Date.now();
  for (let i = 0; i < 5; i++) recordMiss("1.2.3.4", t);
  assert.equal(isLockedOut("1.2.3.4", t), false);
  recordMiss("1.2.3.4", t);
  assert.equal(isLockedOut("1.2.3.4", t), true);
  assert.equal(isLockedOut("9.9.9.9", t), false);
  assert.equal(isLockedOut("1.2.3.4", t + 11 * 60 * 1000), false);
  recordMiss("5.5.5.5", t);
  clearMisses("5.5.5.5");
  assert.equal(isLockedOut("5.5.5.5", t), false);
});
