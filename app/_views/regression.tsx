import { hasNfl, nflMeta, regressionRadar } from "@/lib/nfl";
import { Plain, PageTitle, Section, Takeaway } from "@/components/ui";
import { manager } from "@/lib/league";
import { f1 } from "@/lib/format";
import { UsageTable } from "@/components/usage";

export const metadata = { title: "Regression radar" };

export default function Regression() {
  if (!hasNfl()) return <PageTitle title="Regression radar" sub="NFL data has not been loaded yet. Run npm run fetch-nfl." />;
  const r = regressionRadar();
  const meta = nflMeta();
  return (
    <>
      <PageTitle title="Regression radar" sub={`Who is scoring above or below their chances, through week ${meta.throughWeek}.`} />
      <Plain>
        <p>
          We estimate the full PPR points a player <strong>should</strong> have scored from his chances (targets and carries, or pass attempts for
          QBs) and compare that with what he scored. Far above is a <strong>sell-high</strong> candidate, since touchdowns on few chances rarely last.
          Far below is a <strong>buy-low</strong> candidate. Only rostered players with enough chances are shown.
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
          <strong>Expected</strong> is points a game if every chance scored the league average for his position. <strong>Over / under</strong> is
          actual minus expected. <strong>Last 4</strong>, <strong>Targets</strong> (attempts for QBs) and <strong>Carries</strong> are per game over the
          last four weeks. <strong>Target share</strong> is his slice of the team&apos;s passes, <strong>Snaps</strong> his share of offensive plays. This is
          our own simple model: it ignores matchups, teammate injuries and role changes.
        </p>
      </Plain>
      <Takeaway
        points={[
          r.hot[0] && `${r.hot[0].name} is the biggest sell-high: ${f1(r.hot[0].gapPg)} points a game more than his chances predict${r.hot[0].ownerId ? ` (on ${manager(r.hot[0].ownerId).name}'s team)` : ""}.`,
          r.cold[0] && `${r.cold[0].name} is the biggest buy-low: ${f1(-r.cold[0].gapPg)} points a game fewer than his chances predict${r.cold[0].ownerId ? ` (on ${manager(r.cold[0].ownerId).name}'s team)` : ""}.`,
          "Scoring far above your chances tends to fade, and far below tends to recover, but this is a simple model, not a guarantee.",
        ]}
      />
      <p className="mt-6 text-sm text-fog">Based on {r.count} rostered players. Source: nflverse player stats, snap counts and injury reports.</p>
    </>
  );
}
