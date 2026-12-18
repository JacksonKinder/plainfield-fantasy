import { hasNfl, nflMeta, regressionRadar } from "@/lib/nfl";
import { Plain, PageTitle, Section } from "@/components/ui";
import { UsageTable } from "@/components/usage";

export const metadata = { title: "Regression radar" };

export default function Regression() {
  if (!hasNfl()) return <PageTitle title="Regression radar" sub="NFL data has not been loaded yet. Run npm run fetch-nfl." />;
  const r = regressionRadar();
  const meta = nflMeta();
  return (
    <>
      <PageTitle title="Regression radar" sub={`Who is running hot, who is running cold, through week ${meta.throughWeek} of ${meta.season}.`} />
      <Plain>
        <p>
          Some players score a lot because they get a huge number of chances. Others score a lot because they keep finding the end zone on
          few chances. The second kind rarely lasts. We estimate how many points a player <strong>should</strong> have scored from his
          opportunities (targets and carries for most players, pass attempts for quarterbacks), then compare it to what he actually scored.
          Players well above their expectation are <strong>sell-high</strong> candidates. Players well below it are <strong>buy-low</strong>{" "}
          candidates. This only covers players who are on a team in this league and have had enough chances for the numbers to mean something.
        </p>
      </Plain>
      <Section title="Running hot: sell-high">
        <UsageTable rows={r.hot} owner />
      </Section>
      <Section title="Running cold: buy-low">
        <UsageTable rows={r.cold} owner />
      </Section>
      <Plain title="What the columns mean">
        <p>
          <strong>Expected</strong> is the points a game the player would score if every target, carry or pass attempt turned into the league-wide
          average points for that position. <strong>Over / under</strong> is actual minus expected, per game. Orange means scoring more than the
          chances justify. <strong>Last 4</strong> is points a game over the last four weeks. <strong>Targets</strong> (pass attempts for quarterbacks) and <strong>Carries</strong>{" "}
          are per game over the last four weeks. <strong>Target share</strong> is the slice of his team&apos;s passes thrown his way.{" "}
          <strong>Snaps</strong> is how many of the team&apos;s offensive plays he is on the field for. This is our own simple model, not an
          official stat. It does not know about matchups, injuries to teammates, or role changes.
        </p>
      </Plain>
      <p className="mt-6 text-sm text-fog">Based on {r.count} rostered players. Source: nflverse player stats, snap counts and injury reports.</p>
    </>
  );
}
