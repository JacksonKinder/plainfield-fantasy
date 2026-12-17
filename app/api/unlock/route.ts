import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { gateToken } from "@/lib/gate";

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
  const given = String(form.get("password") ?? "");
  const ok = !!pw && given.length === pw.length && timingSafeEqual(Buffer.from(given), Buffer.from(pw));
  if (!ok) return NextResponse.redirect(new URL(`/unlock?error=1&next=${encodeURIComponent(next)}`, base), 303);
  const res = NextResponse.redirect(new URL(next, base), 303);
  res.cookies.set({ name: "pf_access", value: gateToken(pw!), httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 60 * 60 * 24 * 30, path: "/" });
  return res;
}
