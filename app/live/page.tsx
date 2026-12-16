import { getModel, manager } from "@/lib/league";
import { LiveBoard } from "@/components/LiveBoard";
import { Plain, PageTitle } from "@/components/ui";

export const metadata = { title: "Live scores" };

export default function Live() {
  const cur = getModel().current;
  const teams = Object.fromEntries(cur.teams.map((t) => [t.rosterId, { team: t.teamName, owner: manager(t.ownerId).name }]));
  const bracket = cur.bracket.flatMap((g) => {
    const [a, b] = g.slots;
    return a.rosterId != null && b.rosterId != null ? [{ week: g.week, a: a.rosterId, b: b.rosterId, label: g.label }] : [];
  });
  return (
    <>
      <PageTitle title="Live scores" sub="Game-day scoreboard. It refreshes by itself every minute." />
      <Plain>
        <p>
          This page asks Sleeper for the latest scores every 60 seconds while it is open, so you can leave it on a second screen on Sunday. Scores
          are fantasy points so far. The number moves as NFL games play out. In the playoffs only the real bracket games are shown. If it says the
          scores could not load, Sleeper may be busy. Refresh the page or open the Sleeper app.
        </p>
      </Plain>
      <LiveBoard leagueId={cur.leagueId} teams={teams} bracket={bracket} />
    </>
  );
}
