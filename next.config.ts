import type { NextConfig } from "next";

// Pages that now live inside the analysis hubs keep working at their old addresses.
const moved: [string, string, boolean][] = [
  ["/achievements", "/league-history/achievements", false],
  ["/arcs", "/league-history/arcs", false],
  ["/best-ever", "/league-history/best-ever", false],
  ["/churn", "/waiver-center/churn", false],
  ["/clutch", "/luck-and-skill/clutch", false],
  ["/compare", "/rivalry-center/compare", false],
  ["/consistency", "/luck-and-skill/consistency", false],
  ["/draft-dna", "/drafts/draft-dna", false],
  ["/draft-lab", "/drafts/draft-lab", true],
  ["/draft-receipts", "/drafts/draft-receipts", true],
  ["/droughts", "/league-history/droughts", false],
  ["/eras", "/league-history/eras", false],
  ["/goat", "/league-history/goat", false],
  ["/hall-of-fame", "/league-history/hall-of-fame", false],
  ["/hall-of-shame", "/league-history/hall-of-shame", false],
  ["/hot-hand", "/luck-and-skill/hot-hand", false],
  ["/jinx", "/luck-and-skill/jinx", false],
  ["/lineup-lab", "/lineup-center/lineup-lab", true],
  ["/lineups", "/lineup-center/lineups", true],
  ["/luck", "/luck-and-skill/luck", true],
  ["/matchup-dna", "/rivalry-center/matchup-dna", false],
  ["/milestones", "/league-history/milestones", false],
  ["/panic-meter", "/waiver-center/panic-meter", false],
  ["/playoff-odds", "/title-odds/playoff-odds", false],
  ["/power-rankings", "/title-odds/power-rankings", true],
  ["/redraft", "/drafts/redraft", true],
  ["/regression", "/waiver-center/regression", false],
  ["/regret", "/lineup-center/regret", true],
  ["/rivalries", "/rivalry-center/rivalries", false],
  ["/rivalry-heat", "/rivalry-center/rivalry-heat", false],
  ["/roster-stock", "/lineup-center/roster-stock", true],
  ["/round-value", "/drafts/round-value", false],
  ["/schedule-heatmap", "/luck-and-skill/schedule-heatmap", true],
  ["/skill-vs-luck", "/luck-and-skill/skill-vs-luck", false],
  ["/start-sit", "/lineup-center/start-sit", true],
  ["/timeline", "/league-history/timeline", false],
  ["/title-formula", "/title-odds/title-formula", false],
  ["/tools/draft-day", "/drafts/draft-day", false],
  ["/tools/keepers", "/drafts/keepers", false],
  ["/tools/playoff-path", "/title-odds/playoff-path", false],
  ["/tools/scenarios", "/title-odds/scenarios", false],
  ["/tools/trade", "/trade-center/analyzer", false],
  ["/tools/trade-history", "/trade-center/history-check", false],
  ["/trade-deadline", "/trade-center/trade-deadline", true],
  ["/trade-market", "/trade-center/trade-market", false],
  ["/trade-psychology", "/trade-center/trade-psychology", false],
  ["/trades", "/trade-center/trades", false],
  ["/waiver-instincts", "/waiver-center/waiver-instincts", false],
  ["/waiver-radar", "/waiver-center/waiver-radar", false],
  ["/waivers", "/waiver-center/waivers", false],
];

// Content Security Policy. Pages are prerendered, so nonces are not possible (they need a fresh render per request); inline scripts
// and styles are allowed and everything else is locked to the hosts the site actually uses:
// Sleeper (live scores and avatars), the Supabase alerts function, and YouTube's no-cookie player for big-play clips.
// Development also needs 'unsafe-eval' (React uses eval for its debugging stacks).
const dev = process.env.NODE_ENV !== "production";
const csp = [
  "default-src 'self'",
  // Vercel Analytics and Speed Insights load from the site's own /_vercel/ path in production; in development they use a CDN.
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval' https://va.vercel-scripts.com" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://sleepercdn.com",
  "font-src 'self' data:",
  "connect-src 'self' https://api.sleeper.app https://ejhsivpivizilkipexfq.supabase.co",
  "frame-src https://www.youtube-nocookie.com",
  "media-src 'self'",
  "worker-src 'self'",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
  // No upgrade-insecure-requests: the host already forces https (HSTS) and every outside host above is https, so it adds nothing.
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
];

const nextConfig: NextConfig = {
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  async redirects() {
    return moved.flatMap(([from, to, yearly]) => [
      { source: from, destination: to, permanent: false },
      ...(yearly ? [{ source: `${from}/:year`, destination: `${to}/:year`, permanent: false }] : []),
    ]);
  },
};

export default nextConfig;
