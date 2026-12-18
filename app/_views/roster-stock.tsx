import { getModel, season } from "@/lib/league";
import { rosterStock, type StockJump } from "@/lib/stock";
import { f1, signed } from "@/lib/format";
import { NameLink, PageTitle, Plain, Scroll, Section, YearTabs } from "@/components/ui";
import { StockTicker } from "@/components/StockTicker";

export const dynamicParams = false;
export function generateStaticParams() {
  return getModel().seasons.map((s) => ({ year: String(s.year) }));
}

export async function generateMetadata({ params }: { params: Promise<{ year: string }> }) {
  const { year } = await params;
  return { title: `${year} roster stock` };
}

function JumpTable({ rows }: { rows: StockJump[] }) {
  return (
    <Scroll>
      <table className="tbl">
        <thead>
          <tr>
            <th>Team</th>
            <th className="r">Weeks</th>
            <th className="r">Strength</th>
            <th className="r">Change</th>
            <th>Moves that took effect</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((j) => (
            <tr key={`${j.ownerId}-${j.to}`}>
              <td>
                <NameLink id={j.ownerId} />
              </td>
              <td className="r num">
                {j.from} to {j.to}
              </td>
              <td className="r num">
                {f1(j.before)} to {f1(j.after)}
              </td>
              <td className={`r num ${j.change >= 0 ? "text-win" : "text-loss"}`}>{signed(j.change)}</td>
              <td className="min-w-[18rem] text-sm text-fog">
                {j.moves.length ? (
                  <ul className="space-y-0.5">
                    {j.moves.map((m, i) => (
                      <li key={i}>{m.text}</li>
                    ))}
                  </ul>
                ) : (
                  "No moves"
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Scroll>
  );
}

export default async function RosterStock({ params }: { params: Promise<{ year: string }> }) {
  const year = Number((await params).year);
  const sv = season(year);
  const s = rosterStock(year);
  const flexNote = sv.rosterPositions.filter((p) => p === "FLEX").length;
  const leader = s.teams[0];
  return (
    <>
      <PageTitle title="Roster stock" sub={`${year}: every team's lineup strength week by week, read like a stock ticker.`} />
      <YearTabs base="/lineup-center/roster-stock" years={getModel().seasons.map((x) => x.year)} active={year} />
      <Plain>
        <p>
          <strong>Lineup strength</strong> is what a team&apos;s best possible lineup should score that week, using only what was known before the
          week started. Each player is valued at his points per game on league rosters in the earlier weeks of this season, counting only weeks he
          scored more than 0 (a 0 is usually a bye or an injury). A player with no games yet this season uses his points per game from last
          season, or 0 if he has none. Week 5, for example, only ever looks at weeks 1 to 4.
        </p>
        <p>
          The best lineup is built from the whole roster that week: the highest-valued player fills each set slot ({sv.rosterPositions
            .filter((p) => !["BN", "IR", "TAXI", "FLEX"].includes(p))
            .join(", ")}
          ), then the {flexNote === 1 ? "FLEX spot goes" : `${flexNote} FLEX spots go`} to the best running backs, receivers and tight ends left.
          It does not know about byes or injuries that week, so it measures the roster, not the lineup a manager actually set.
        </p>
        <p>
          The faint dashed line is what the team actually scored. A <strong>T</strong> marks a week with a trade and a <strong>+</strong> a week
          with a waiver claim or free-agent add; hover over a point to see who came and went. A move counts in the week it took effect. Playoff
          weeks only show for teams that played a winners-bracket game that week.
          {s.blind != null && ` ${year} is the first season on record, so week ${s.blind} has no earlier games to value players with and is left out.`}
        </p>
        <p>
          Values rest on very few games early in the season, so the first few weeks swing the most, often with no moves at all.
        </p>
      </Plain>

      <Section title="The ticker" note={<p className="mt-1 text-sm text-fog">Opens on the regular-season leader, {leader.name}. Pick any team, or tap one of the small charts.</p>}>
        <StockTicker teams={s.teams} frame={{ weeks: s.weeks, playoffStart: s.playoffStart, yMin: s.yMin, yMax: s.yMax }} start={leader.ownerId} />
      </Section>

      <Section title="Biggest jumps">
        <JumpTable rows={s.rises} />
        <p className="mt-2 text-sm text-fog">The {s.rises.length} biggest one-week rises in lineup strength, from a team&apos;s previous game week to the next.</p>
      </Section>

      <Section title="Biggest drops">
        <JumpTable rows={s.falls} />
      </Section>

      <Section title="Start to finish">
        <Scroll>
          <table className="tbl">
            <thead>
              <tr>
                <th>Team</th>
                <th className="r">First week</th>
                <th className="r">Strength</th>
                <th className="r">Last week</th>
                <th className="r">Strength</th>
                <th className="r">Change</th>
              </tr>
            </thead>
            <tbody>
              {s.change.map((c) => (
                <tr key={c.ownerId}>
                  <td>
                    <NameLink id={c.ownerId} /> <span className="text-sm text-fog">{c.teamName}</span>
                  </td>
                  <td className="r num">{c.firstWeek}</td>
                  <td className="r num">{f1(c.first)}</td>
                  <td className="r num">{c.lastWeek}</td>
                  <td className="r num">{f1(c.last)}</td>
                  <td className={`r num ${c.change >= 0 ? "text-win" : "text-loss"}`}>{signed(c.change)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Scroll>
        <p className="mt-2 text-sm text-fog">Each team&apos;s strength in its first week against its last game week of the season.</p>
      </Section>
    </>
  );
}
