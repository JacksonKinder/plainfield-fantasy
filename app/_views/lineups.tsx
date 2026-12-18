import { getModel } from "@/lib/league";
import { lineups } from "@/lib/analytics";
import { f1, pct } from "@/lib/format";
import { Chip, Plain, PageTitle, Scroll, Section, Takeaway, YearTabs } from "@/components/ui";

export const dynamicParams = false;
export function generateStaticParams() {
  return getModel().seasons.map((s) => ({ year: String(s.year) }));
}

export async function generateMetadata({ params }: { params: Promise<{ year: string }> }) {
  const { year } = await params;
  return { title: `${year} lineup efficiency` };
}

export default async function Lineups({ params }: { params: Promise<{ year: string }> }) {
  const year = Number((await params).year);
  const { teams, mistakes } = lineups(year);
  return (
    <>
      <PageTitle title={`${year} lineup efficiency`} sub="Who sets the best lineup, and who leaves points on the bench?" />
      <YearTabs base="/lineup-center/lineups" years={getModel().seasons.map((s) => s.year)} active={year} />
      <Plain>
        <p>
          Every week each manager picks who starts. After the games we can look back and build the <strong>best possible lineup</strong> from the
          players they had. Efficiency is the points a manager actually scored divided by that best-possible total. 100% would mean a perfect
          lineup. This page only counts regular-season weeks.
        </p>
      </Plain>
      <Scroll>
        <table className="tbl">
          <thead>
            <tr>
              <th>#</th>
              <th>Manager</th>
              <th className="r">Efficiency</th>
              <th className="r">Actual points</th>
              <th className="r">Best possible</th>
              <th className="r">Left on bench</th>
              <th className="r">Perfect weeks</th>
            </tr>
          </thead>
          <tbody>
            {teams.map((t, i) => (
              <tr key={t.ownerId}>
                <td className="num text-fog">{i + 1}</td>
                <td>
                  <p className="font-semibold">{t.teamName}</p>
                  <p className="text-sm text-fog">
                    <Chip id={t.ownerId} />
                  </p>
                </td>
                <td className={`r num font-semibold ${i < 3 ? "text-win" : i >= teams.length - 3 ? "text-loss" : ""}`}>{pct(t.efficiency)}</td>
                <td className="r num">{f1(t.actual)}</td>
                <td className="r num">{f1(t.best)}</td>
                <td className="r num">{f1(t.left)}</td>
                <td className="r num">
                  {t.perfectWeeks} of {t.weeks}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Scroll>
      <Plain>
        <p>
          <strong>Left on bench</strong> is the total points between the best lineup and the real one. A perfect week means the manager started
          exactly the best players available. Nobody is perfect every week, and some of this is just unlucky injuries and late scratches.
        </p>
      </Plain>

      <Section title="Biggest lineup regrets">
        <ul className="space-y-3">
          {mistakes.map((w, i) => (
            <li key={i} className="rounded-md border border-chalk/10 bg-pitch/60 p-4">
              <p className="flex flex-wrap items-center gap-2 font-semibold">
                <Chip id={w.ownerId} />
                <span className="text-fog">
                  week {w.week} · scored {f1(w.actual)}, best possible {f1(w.best)}
                </span>
                <span className="rounded bg-loss/20 px-2 py-0.5 text-sm text-loss">−{f1(w.gap)}</span>
              </p>
              <p className="mt-2 text-sm text-win">Should have started: {w.benchedStars.join(", ") || "-"}</p>
              <p className="text-sm text-loss">Started instead: {w.startedDuds.join(", ") || "-"}</p>
            </li>
          ))}
        </ul>
        <Plain>
          <p>
            These are the ten worst single weeks of the season. The green line shows the players who were on the bench and scored enough to
            belong in the lineup. The red line shows the starters they should have swapped out.
          </p>
        </Plain>
      </Section>
      {teams.length > 0 && (() => {
        const byEff = [...teams].sort((a, b) => b.efficiency - a.efficiency);
        const byLeft = [...teams].sort((a, b) => b.left - a.left);
        const avgLeft = teams.reduce((a, t) => a + t.left / Math.max(1, t.weeks), 0) / teams.length;
        return (
          <Takeaway
            points={[
              `${byEff[0].teamName} set the best lineups, scoring ${pct(byEff[0].efficiency)} of what its best possible lineups would have.`,
              `${byLeft[0].teamName} left the most on the bench: ${f1(byLeft[0].left)} points over the regular season.`,
              `The average team left about ${f1(avgLeft)} points a week on its bench. A few points a week is normal; nobody picks perfectly.`,
            ]}
          />
        );
      })()}
    </>
  );
}
