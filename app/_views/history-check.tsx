import { tradeHistoryData } from "@/lib/moves";
import { MovesTradeHistory } from "@/components/MovesTradeHistory";
import { Plain, PageTitle } from "@/components/ui";

export const metadata = { title: "What would history say?" };

export default function TradeHistoryTool() {
  const d = tradeHistoryData();
  return (
    <>
      <PageTitle title="What would history say?" sub="Find the past league trades most like yours and see how they turned out." />
      <Plain>
        <p>
          Pick the players you would give and the players you would get. We look at every two-team trade in league history. For each side of
          each trade we count the players by position (QB, RB, WR, TE) and add up their points a game before the trade. A trade is close to yours
          when both baskets match: 2 points of distance for each missing or extra player at a position, plus 1 for every 3 points a game of
          difference. The 5 closest trades are shown with how many points each side scored after the trade, through the end of that season.
        </p>
        <p>
          Your players use this season&apos;s points a game. Past trades use points a game before the trade, from the weeks the player was on a
          roster in this league (or last season if none). Picks, injuries and context are not modeled. Past results show what happened, not what
          will.
        </p>
      </Plain>
      {d.players.length && d.hist.length ? (
        <MovesTradeHistory players={d.players} trades={d.hist} />
      ) : (
        <p className="mt-6 text-fog">Trade or NFL data has not been loaded yet. Run npm run fetch-nfl.</p>
      )}
    </>
  );
}
