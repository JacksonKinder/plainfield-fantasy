import { NextResponse, type NextRequest } from "next/server";
import { checkGateCookie, GATE_COOKIE } from "./lib/gate";

// Optional league password. Set SITE_PASSWORD in the host's environment to turn it on.
// With no SITE_PASSWORD the site is open.
// The alerts service worker (sw.js) and status.json stay public: browsers fetch the worker in the background, and
// the alerts sender reads status.json. Neither holds private data. robots.txt (tells crawlers to stay out) and the host's own
// /_vercel/ analytics paths are public too.
export function proxy(req: NextRequest) {
  const pw = process.env.SITE_PASSWORD;
  if (!pw) return NextResponse.next();
  const path = req.nextUrl.pathname;
  if (path === "/unlock" || path === "/api/unlock") return NextResponse.next();
  if (checkGateCookie(pw, req.cookies.get(GATE_COOKIE)?.value)) return NextResponse.next();
  const url = req.nextUrl.clone();
  url.pathname = "/unlock";
  url.search = `?next=${encodeURIComponent(path + req.nextUrl.search)}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|icon|apple-icon|sw.js|status.json|robots.txt|_vercel).*)"],
};
