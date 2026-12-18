import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

// The login cookie is "<expiry>.<nonce>.<signature>". The signature is keyed with the league password, so only someone who
// knew it could have made the cookie, and every login produces a different cookie that stops working after the expiry.
export const GATE_COOKIE = "pf_access";
export const GATE_MAX_AGE = 60 * 60 * 24 * 30; // seconds

const sign = (password: string, payload: string) => createHmac("sha256", password).update(`plainfield-gate-v2|${payload}`).digest("hex");

export function makeGateCookie(password: string, now = Date.now()): string {
  const payload = `${Math.floor(now / 1000) + GATE_MAX_AGE}.${randomBytes(8).toString("hex")}`;
  return `${payload}.${sign(password, payload)}`;
}

export function checkGateCookie(password: string, value: string | undefined, now = Date.now()): boolean {
  if (!value) return false;
  const parts = value.split(".");
  if (parts.length !== 3) return false;
  const [exp, nonce, sig] = parts;
  if (!/^\d+$/.test(exp) || Number(exp) * 1000 < now) return false;
  const want = Buffer.from(sign(password, `${exp}.${nonce}`));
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
