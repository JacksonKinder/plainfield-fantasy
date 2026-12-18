import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { clearMisses, GATE_COOKIE, GATE_MAX_AGE, isLockedOut, makeGateCookie, recordMiss } from "@/lib/gate";

// Resolve against the site and keep only same-origin paths ("/\evil.com" parses as //evil.com).
const safeNext = (n: string | null, base: URL) => {
  if (!n || !n.startsWith("/")) return "/";
  const u = new URL(n, base);
  return u.origin === base.origin ? u.pathname + u.search + u.hash : "/";
};

export async function POST(req: Request) {
  const form = await req.formData();
  const pw = process.env.SITE_PASSWORD;
  const base = new URL(req.url);
  const next = safeNext(String(form.get("next") ?? "/"), base);
  const back = (error: number) => NextResponse.redirect(new URL(`/unlock?error=${error}&next=${encodeURIComponent(next)}`, base), 303);
  const who = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (isLockedOut(who)) return back(2);
  const given = String(form.get("password") ?? "");
  const ok = !!pw && given.length === pw.length && timingSafeEqual(Buffer.from(given), Buffer.from(pw));
  if (!ok) {
    recordMiss(who);
    return back(1);
  }
  clearMisses(who);
  const res = NextResponse.redirect(new URL(next, base), 303);
  res.cookies.set({ name: GATE_COOKIE, value: makeGateCookie(pw!), httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: GATE_MAX_AGE, path: "/" });
  return res;
}
