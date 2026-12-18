import { consistency, type ConsRow } from "@/lib/insights";
import { manager } from "@/lib/league";
import { f1 } from "@/lib/format";
import { Chip, Plain, PageTitle, Scroll, Section, Takeaway } from "@/components/ui";
import { InsightTabs } from "@/components/InsightTabs";
import { InsightScatter } from "@/components/InsightScatter";

export const metadata = { title: "Consistency" };

function View({ rows, name }: { rows: ConsRow[]; name: string }) {
  return (
    <div className="space-y-6">
      <div className="mx-auto max-w-[640px]">
        <InsightScatter
          ariaLabel={`${name}: average score against volatility for each manager`}
          xLabel="Average weekly score"
          yLabel="Volatility (standard deviation)"
          points={rows.map((r) => ({
            id: r.ownerId,
            label: manager(r.ownerId).name.slice(0, 9),
            color: manager(r.ownerId).color,
            x: r.avg,
            y: r.vol,
            tip: `${manager(r.ownerId).name}: averages ${f1(r.avg)}, volatility ${f1(r.vol)}, ${r.profile}`,
          }))}
        />
        <p className="mt-1 text-center text-sm text-fog">Right means a higher scoring team. Up means a wilder one. Dashed lines are the group average.</p>
      </div>
      <Scroll>
        <table className="tbl">
          <thead>
            <tr>
              <th>Manager</th>
              <th>Profile</th>
              <th className="r">Weeks</th>
              <th className="r">Average</th>
              <th className="r">Floor</th>
              <th className="r">Ceiling</th>
              <th className="r">Volatility</th>
              <th className="r">Boom weeks</th>
              <th className="r">Bust weeks</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.ownerId}>
                <td>
                  <Chip id={r.ownerId} />
                </td>
                <td className="text-sm">{r.profile}</td>
                <td className="r num text-fog">{r.weeks}</td>
                <td className="r num font-semibold">{f1(r.avg)}</td>
                <td className="r num">{f1(r.floor)}</td>
                <td className="r num">{f1(r.ceiling)}</td>
                <td className="r num">{f1(r.vol)}</td>
                <td className="r num text-win">{r.boom}</td>
                <td className="r num text-loss">{r.bust}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Scroll>
    </div>
  );
}

export default function Consistency() {
  const { seasons, allTime } = consistency();
  const tabs = [
    { id: "all", label: "All time", content: <View rows={allTime} name="All time" /> },
    ...[...seasons].reverse().map((s) => ({ id: String(s.year), label: String(s.year), content: <View rows={s.rows} name={String(s.year)} /> })),
  ];
  return (
    <>
      <PageTitle title="Consistency" sub="Who you can count on, and who swings week to week." />
      <Plain>
        <p>
          <strong>Floor</strong> is a manager&apos;s 25th percentile week (a quarter of their weeks were worse). <strong>Ceiling</strong> is the 75th
          percentile week. <strong>Volatility</strong> is how far weekly scores swing from the average. A <strong>boom</strong> week is a top-3 score
          in the league, a <strong>bust</strong> week is a bottom-3 score.
        </p>
        <p>Profiles compare managers within the same view: the calmest third is Steady, the wildest third is Boom or bust or Erratic.</p>
      </Plain>
      <Section title="Average vs volatility">
        <InsightTabs tabs={tabs} />
      </Section>
      {allTime.length > 1 && (() => {
        const steady = [...allTime].sort((a, b) => a.vol - b.vol)[0];
        const wild = [...allTime].sort((a, b) => b.vol - a.vol)[0];
        const boom = [...allTime].sort((a, b) => b.boom - a.boom)[0];
        return (
          <Takeaway
            points={[
              `${manager(steady.ownerId).name} is the most predictable, with weekly scores that swing only ${f1(steady.vol)} points around the average.`,
              `${manager(wild.ownerId).name} is the wildest, swinging ${f1(wild.vol)} points. Their best weeks are great and their worst are rough.`,
              `${manager(boom.ownerId).name} has had the most boom weeks (${boom.boom}), meaning a top-3 score in the league.`,
              "A steady team is easier to trust week to week, but in a playoff game a team that can boom is the one nobody wants to face.",
            ]}
          />
        );
      })()}
    </>
  );
}
