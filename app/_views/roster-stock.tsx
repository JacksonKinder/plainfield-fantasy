import { getModel, season } from "@/lib/league";
import { rosterStock, type StockJump } from "@/lib/stock";
import { f1, signed } from "@/lib/format";
import { NameLink, PageTitle, Plain, Scroll, Section, Takeaway, YearTabs } from "@/components/ui";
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
      <PageTitle title="Roster stock" sub={`${year}: each team's lineup strength, week by week.`} />
      <YearTabs base="/lineup-center/roster-stock" years={getModel().seasons.map((x) => x.year)} active={year} />
      <Plain>
        <p>
          <strong>Lineup strength</strong> is what a team&apos;s best possible lineup should score that week, using only what was known before it. Each
          player is valued at his points per game in earlier weeks this season (last season's if none yet). It does not know about byes or injuries
          that week, so it measures the roster, not the lineup a manager set.
        </p>
        <p>
          The dashed line is what the team scored. <strong>T</strong> marks a trade week and <strong>+</strong> a waiver or free-agent add. Early weeks
          swing the most because values rest on few games.
          {s.blind != null && ` ${year} is the first season on record, so week ${s.blind} has no earlier games and is left out.`}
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
      {s.change.length > 1 && (() => {
        const up = s.change[0];
        const down = s.change.at(-1)!;
        const jump = s.rises[0];
        const name = (id: string) => s.teams.find((t) => t.ownerId === id)?.name ?? "";
        return (
          <Takeaway
            points={[
              `${name(up.ownerId)} built the most strength over the season (${signed(up.change)} points) and ${name(down.ownerId)} lost the most (${signed(down.change)}).`,
              jump && `The biggest one-week jump was ${name(jump.ownerId)}, up ${f1(jump.change)} points in week ${jump.to}${jump.moves.length ? ", the week of " + (jump.moves.length === 1 ? "a roster move" : jump.moves.length + " roster moves") : ""}.`,
              "Strength is what the roster could score, not what it did, so a team can look strong and still lose to a bad week or a bad lineup.",
            ]}
          />
        );
      })()}
    </>
  );
}
