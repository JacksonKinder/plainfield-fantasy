import type { NextConfig } from "next";

// Pages that now live inside the analysis hubs keep working at their old addresses.
const moved: [string, string, boolean][] = [
  ["/churn", "/waiver-center/churn", false],
  ["/clutch", "/luck-and-skill/clutch", false],
  ["/consistency", "/luck-and-skill/consistency", false],
  ["/draft-dna", "/drafts/draft-dna", false],
  ["/draft-lab", "/drafts/draft-lab", true],
  ["/draft-receipts", "/drafts/draft-receipts", true],
  ["/hot-hand", "/luck-and-skill/hot-hand", false],
  ["/jinx", "/luck-and-skill/jinx", false],
  ["/lineup-lab", "/lineup-center/lineup-lab", true],
  ["/lineups", "/lineup-center/lineups", true],
  ["/luck", "/luck-and-skill/luck", true],
  ["/panic-meter", "/waiver-center/panic-meter", false],
  ["/playoff-odds", "/title-odds/playoff-odds", false],
  ["/power-rankings", "/title-odds/power-rankings", true],
  ["/redraft", "/drafts/redraft", true],
  ["/regression", "/waiver-center/regression", false],
  ["/regret", "/lineup-center/regret", true],
  ["/roster-stock", "/lineup-center/roster-stock", true],
  ["/round-value", "/drafts/round-value", false],
  ["/schedule-heatmap", "/luck-and-skill/schedule-heatmap", true],
  ["/skill-vs-luck", "/luck-and-skill/skill-vs-luck", false],
  ["/start-sit", "/lineup-center/start-sit", true],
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

const nextConfig: NextConfig = {
  async redirects() {
    return moved.flatMap(([from, to, yearly]) => [
      { source: from, destination: to, permanent: false },
      ...(yearly ? [{ source: `${from}/:year`, destination: `${to}/:year`, permanent: false }] : []),
    ]);
  },
};

export default nextConfig;
