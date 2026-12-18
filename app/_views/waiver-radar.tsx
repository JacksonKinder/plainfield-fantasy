import { hasNfl, waiverRadar } from "@/lib/nfl";
import { Plain, PageTitle, Section, Takeaway } from "@/components/ui";
import { f1 } from "@/lib/format";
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
          Players on no team in the league, ranked by a mix of their full PPR points over the last four weeks and the points their chances (targets,
          carries, attempts) should have produced. Good chances keep producing more than a lucky week. Rosters are from the last data refresh, so check
          Sleeper before you bid.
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
          <strong>Points a game</strong> is the season average and <strong>Last 4</strong> the recent one. <strong>Expected</strong> and{" "}
          <strong>Over / under</strong> are explained on the Regression radar. Target share and snaps show the size of his role. A red tag is the latest
          injury designation.
        </p>
      </Plain>
      <Takeaway
        points={[
          w.top[0] && `${w.top[0].name} (${w.top[0].pos}, ${w.top[0].team}) ranks first among free agents: ${f1(w.top[0].last4)} points a game over the last four weeks, with chances worth ${f1(w.top[0].expPg)}.`,
          ...(["QB", "RB", "WR", "TE"] as const).map((p) => w.byPos[p][0] && `Best ${p}: ${w.byPos[p][0].name} (${f1(w.byPos[p][0].last4)} over the last four weeks).`),
          "Roster data is as of the last refresh, so confirm a player is still free before planning around him.",
        ]}
      />
      <p className="mt-6 text-sm text-fog">Based on {w.count} unrostered players with enough recent games. Source: nflverse.</p>
    </>
  );
}
