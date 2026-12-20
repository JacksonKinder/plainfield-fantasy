import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { callRpc } from "./supabase-public";

// The login cookie is "<expiry>.<nonce>.<signature>". The signature is keyed with the league password, so only someone who
// knew it could have made the cookie, and every login produces a different cookie that stops working after the expiry.
export const GATE_COOKIE = "pf_access";
export const GATE_MAX_AGE = 60 * 60 * 24 * 30; // seconds

// To log everyone out without changing the password, change GATE_EPOCH here (any new text) or set SITE_SESSION_EPOCH in the host's
// environment, then redeploy. Every cookie signed under the old value stops working; people sign in again with the same password.
export const GATE_EPOCH = "";
export const currentEpoch = () => [GATE_EPOCH, process.env.SITE_SESSION_EPOCH?.trim() ?? ""].filter(Boolean).join(".");

// With no epoch set the signed text is exactly what it was before epochs existed, so turning this feature on logged nobody out.
const sign = (password: string, payload: string, epoch: string) =>
  createHmac("sha256", password).update(`plainfield-gate-v2${epoch ? `|${epoch}` : ""}|${payload}`).digest("hex");

export function makeGateCookie(password: string, now = Date.now(), epoch = currentEpoch()): string {
  const payload = `${Math.floor(now / 1000) + GATE_MAX_AGE}.${randomBytes(8).toString("hex")}`;
  return `${payload}.${sign(password, payload, epoch)}`;
}

export function checkGateCookie(password: string, value: string | undefined, now = Date.now(), epoch = currentEpoch()): boolean {
  if (!value) return false;
  const parts = value.split(".");
  if (parts.length !== 3) return false;
  const [exp, nonce, sig] = parts;
  if (!/^\d+$/.test(exp) || Number(exp) * 1000 < now) return false;
  const want = Buffer.from(sign(password, `${exp}.${nonce}`, epoch));
  const got = Buffer.from(sig);
  return got.length === want.length && timingSafeEqual(got, want);
}

// Best-effort limit on wrong passwords: 6 misses per visitor per 10 minutes. The counts live in this server instance's memory,
// so on a host that runs several instances the limit is per instance. It slows guessing; it is not a hard wall.
const WINDOW_MS = 10 * 60 * 1000;
const MAX_MISSES = 6;
const misses = new Map<string, number[]>();

const recent = (key: string, now: number) => (misses.get(key) ?? []).filter((t) => now - t < WINDOW_MS);

export function isLockedOut(key: string, now = Date.now()): boolean {
  return recent(key, now).length >= MAX_MISSES;
}

export function recordMiss(key: string, now = Date.now()): void {
  const list = recent(key, now);
  list.push(now);
  misses.set(key, list);
  if (misses.size > 5000) for (const [k, v] of misses) if (!v.some((t) => now - t < WINDOW_MS)) misses.delete(k);
}

export function clearMisses(key: string): void {
  misses.delete(key);
}

// The shared limit, counted in the database so every server instance sees the same numbers. It counts every attempt (right or
// wrong), because calling the counter directly must not be able to lower a count. Ten tries per visitor per ten minutes is far
// more than a person needs.
// The counter can be called by anyone with the public key, so two things are deliberately left out:
// - No site-wide block: anyone could pile up attempts under random keys and lock every member out.
// - No guessable visitor keys: the key is an HMAC keyed with the site password, so nobody can compute a member's key from their
//   address and lock that member out. Random keys only fill rows nobody uses.
// If someone floods the table until it is full, the counter answers "unknown" and the gate falls back to the per-instance limit.
export const SHARED_MAX_PER_VISITOR = 10;

/** A stable key for a visitor's address that cannot be reversed, or worked out without the site password. */
export const visitorKey = (address: string, secret: string) => createHmac("sha256", secret).update(`plainfield-gate|${address}`).digest("hex").slice(0, 32);

/**
 * Records one attempt in the shared counter. Returns true when the visitor is over the limit, false when not, and null when the
 * counter could not be reached or is full, in which case the caller falls back to the in-memory limit.
 */
export async function sharedLockout(address: string, secret: string, fetchImpl?: typeof fetch): Promise<boolean | null> {
  const r = await callRpc<{ mine: number | null }>("gate_attempt", { p_visitor: visitorKey(address, secret) }, { fetchImpl });
  if (!r || typeof r.mine !== "number") return null;
  return r.mine > SHARED_MAX_PER_VISITOR;
}
