import { Plain, PageTitle } from "@/components/ui";
import { WhatsNewFeed } from "@/components/WhatsNewFeed";
import { buildFeed, teamCards } from "@/lib/feed";

export const metadata = { title: "What's new" };

export default function WhatsNew() {
  const feed = buildFeed();
  return (
    <>
      <PageTitle title="What's new" sub="The last few weeks in the league, newest first." />
      <Plain>
        <p>
          This is a running list of what happened: final scores, the high score and closest game of each week, trades, waiver claims and injury
          tags on current rosters. It is built from the same league data as the rest of the site, so it updates when the data does, not minute
          by minute.
        </p>
        <p>
          If you picked your team on the My team page, the list starts with just your team. Use the buttons to see the whole league.
        </p>
      </Plain>
      <WhatsNewFeed feed={feed} validIds={teamCards().map((c) => c.id)} />
    </>
  );
}
