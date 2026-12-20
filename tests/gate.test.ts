// Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { checkGateCookie, clearMisses, GATE_MAX_AGE, isLockedOut, makeGateCookie, recordMiss, SHARED_MAX_PER_VISITOR, sharedLockout, visitorKey } from "../lib/gate.ts";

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

test("changing the session epoch logs everyone out, and no epoch keeps today's cookies working", () => {
  const before = makeGateCookie("hunter2", Date.now(), "");
  assert.ok(checkGateCookie("hunter2", before, Date.now(), ""));
  assert.equal(checkGateCookie("hunter2", before, Date.now(), "2"), false);
  const after = makeGateCookie("hunter2", Date.now(), "2");
  assert.ok(checkGateCookie("hunter2", after, Date.now(), "2"));
  assert.equal(checkGateCookie("hunter2", after, Date.now(), ""), false);
});

const fakeFetch = (reply: unknown, seen: string[] = [], status = 200) =>
  (async (_url: unknown, init?: RequestInit) => {
    seen.push(String(init?.body));
    return new Response(JSON.stringify(reply), { status });
  }) as typeof fetch;

test("the shared counter locks a visitor out past ten tries, and a site-wide flood locks nobody out", async () => {
  assert.equal(await sharedLockout("1.2.3.4", "pw", fakeFetch({ mine: 10, everyone: 50 })), false);
  assert.equal(await sharedLockout("1.2.3.4", "pw", fakeFetch({ mine: SHARED_MAX_PER_VISITOR + 1, everyone: 50 })), true);
  // Anyone can call the counter, so piling up attempts under made-up keys must not block a real member.
  assert.equal(await sharedLockout("1.2.3.4", "pw", fakeFetch({ mine: 0, everyone: 5000 })), false);
});

test("a full counter answers unknown, and the gate falls back instead of skipping the limit", async () => {
  assert.equal(await sharedLockout("1.2.3.4", "pw", fakeFetch({ mine: null, everyone: 1000 })), null);
});

test("visitor keys need the site password, so nobody can work out a member's key and lock them out", () => {
  assert.notEqual(visitorKey("203.0.113.9", "pw"), visitorKey("203.0.113.9", "other"));
  assert.equal(visitorKey("203.0.113.9", "pw"), visitorKey("203.0.113.9", "pw"));
});

test("the shared counter never sees a raw address, and a failure falls back (null) instead of locking anyone out", async () => {
  const seen: string[] = [];
  await sharedLockout("203.0.113.9", "pw", fakeFetch({ mine: 1, everyone: 1 }, seen));
  assert.equal(seen.length, 1);
  assert.ok(!seen[0].includes("203.0.113.9"));
  assert.ok(seen[0].includes(visitorKey("203.0.113.9", "pw")));
  assert.equal(await sharedLockout("1.2.3.4", "pw", fakeFetch({ message: "down" }, [], 503)), null);
  assert.equal(await sharedLockout("1.2.3.4", "pw", (async () => { throw new Error("offline"); }) as typeof fetch), null);
  assert.equal(await sharedLockout("1.2.3.4", "pw", fakeFetch(null)), null);
});
