import { scenarioData } from "@/lib/tools";
import { ScenarioBracket } from "@/components/ScenarioBracket";
import { Plain, PageTitle } from "@/components/ui";

export const metadata = { title: "Playoff scenarios" };

export default function Scenarios() {
  const d = scenarioData();
  return (
    <>
      <PageTitle title="Playoff scenarios" sub="Pick the winners and see how likely your bracket is." />
      <Plain>
        <p>
          Click a team to make it the winner of its game. The bracket fills in as you go. Each box shows that team&apos;s chance of winning the
          matchup, estimated from how it has scored this season. At the top you see the chance that your exact path plays out. A bracket full of
          upsets will have a tiny number, and that is the fun. Games that are already played are locked.
        </p>
      </Plain>
      <ScenarioBracket games={d.games} params={d.params} names={d.names} />
    </>
  );
}
