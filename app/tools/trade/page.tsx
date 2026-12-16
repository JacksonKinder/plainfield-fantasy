import { tradeRosters } from "@/lib/tools";
import { TradeAnalyzer } from "@/components/TradeAnalyzer";
import { Plain, PageTitle } from "@/components/ui";

export const metadata = { title: "Trade analyzer" };

export default function TradePage() {
  const rosters = tradeRosters();
  if (!Object.keys(rosters).length) return <PageTitle title="Trade analyzer" sub="NFL data has not been loaded yet. Run npm run fetch-nfl." />;
  return (
    <>
      <PageTitle title="Trade analyzer" sub="See who wins a trade before you send it." />
      <Plain>
        <p>
          Pick two managers, then check the players each one would give up. We rebuild both starting lineups (QB, 2 RB, 2 WR, TE, and 2 FLEX) before
          and after the trade, using each player&apos;s points a game this season blended with his last four weeks. The number next to each player is
          that blend. The verdict shows how many points a game each lineup gains or loses. A trade that gives away a bench player for a starter can
          be great even if the names look even. Kickers, defenses, and injuries are not modeled, so use this as a starting point, not the final word.
        </p>
      </Plain>
      <TradeAnalyzer rosters={rosters} />
    </>
  );
}
