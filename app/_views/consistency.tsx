import { consistency, type ConsRow } from "@/lib/insights";
import { manager } from "@/lib/league";
import { f1 } from "@/lib/format";
import { Chip, Plain, PageTitle, Scroll, Section } from "@/components/ui";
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
      <PageTitle title="Consistency" sub="Who you can set your watch by, and who swings between hero and zero." />
      <Plain>
        <p>
          Every regular season week is a score. <strong>Floor</strong> is the 25th percentile week: a quarter of that manager&apos;s weeks were worse.{" "}
          <strong>Ceiling</strong> is the 75th percentile week: a quarter were better. <strong>Volatility</strong> is the standard deviation of the
          weekly scores, so a bigger number means a wider swing from week to week.
        </p>
        <p>
          A <strong>boom week</strong> is a score in the top 3 of the whole league that week. A <strong>bust week</strong> is a score in the bottom 3.
          Profiles compare each manager to the others in the same view. The calmest third is Steady and strong or Steady but modest, depending on
          whether the average is above or below the middle. The wildest third is Boom or bust (above the middle) or Erratic and low scoring (below it).
          Everyone in between is Balanced. All-time numbers pool raw scores from every season, so
          a manager from a higher scoring year will read a little higher.
        </p>
      </Plain>
      <Section title="Average vs volatility">
        <InsightTabs tabs={tabs} />
      </Section>
    </>
  );
}
