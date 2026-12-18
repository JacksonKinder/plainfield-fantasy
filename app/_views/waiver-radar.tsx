import { hasNfl, waiverRadar } from "@/lib/nfl";
import { Plain, PageTitle, Section } from "@/components/ui";
import { UsageTable } from "@/components/usage";

export const metadata = { title: "Waiver radar" };

export default function WaiverRadar() {
  if (!hasNfl()) return <PageTitle title="Waiver radar" sub="NFL data has not been loaded yet. Run npm run fetch-nfl." />;
  const w = waiverRadar();
  return (
    <>
      <PageTitle title="Waiver radar" sub={`Free agents worth a look, through week ${w.throughWeek}.`} />
      <Plain>
        <p>
          These are players who are not on any team in the league right now. We rank them by a mix of two things: how many fantasy points they
          have scored over the last four weeks, and how many points their chances (targets, carries, pass attempts) should have produced. A
          player with good chances is more likely to keep producing than one who got lucky. Roster data comes from the last time the league
          data was refreshed, so check Sleeper before you bid.
        </p>
      </Plain>
      <Section title="Best available overall">
        <UsageTable rows={w.top} />
      </Section>
      {(["QB", "RB", "WR", "TE"] as const).map((p) => (
        <Section key={p} title={`Best available ${p}`}>
          <UsageTable rows={w.byPos[p]} />
        </Section>
      ))}
      <Plain title="What the columns mean">
        <p>
          <strong>Points a game</strong> is the season average. <strong>Last 4</strong> is the recent average. <strong>Expected</strong> and{" "}
          <strong>Over / under</strong> are explained on the Regression radar page. <strong>Target share</strong> and <strong>Snaps</strong> show
          how big a role the player has. A red tag is an injury report designation from the latest week.
        </p>
      </Plain>
      <p className="mt-6 text-sm text-fog">Based on {w.count} unrostered players with enough recent games. Source: nflverse.</p>
    </>
  );
}
