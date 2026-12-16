import Link from "next/link";
import { getModel } from "@/lib/league";
import { awardTally, weeklyAwards } from "@/lib/awards";
import { Chip, NameLink, PageTitle, Plain, Scroll, Section, YearTabs } from "@/components/ui";

export const dynamicParams = false;
export function generateStaticParams() {
  return getModel().seasons.map((s) => ({ year: String(s.year) }));
}

export async function generateMetadata({ params }: { params: Promise<{ year: string }> }) {
  const { year } = await params;
  return { title: `${year} weekly awards` };
}

export default async function Awards({ params }: { params: Promise<{ year: string }> }) {
  const year = Number((await params).year);
  const weeks = weeklyAwards(year);
  const tally = awardTally(year);
  return (
    <>
      <PageTitle title={`${year} weekly awards`} sub="Six awards for every finished week, handed out by the numbers." />
      <YearTabs base="/awards" years={getModel().seasons.map((s) => s.year)} active={year} />
      <Plain>
        <p>
          Each finished week gets six awards. Choke of the week goes to the biggest favorite who lost, judged by season scoring average
          before that week. If nobody favored lost, it goes to the biggest drop below a team&apos;s own average in a loss. Bench blunder is
          the most points left on the bench in a loss. Unluckiest loss is the highest score that lost. Luckiest win is the lowest score that
          won. Waiver hero is the best starter the team picked up earlier that season. Top dog is the high score.
        </p>
        <p>
          Bench blunder only covers regular season weeks, because lineups are graded for those weeks only. Want the story instead? See the{" "}
          <Link href={`/recaps/${year}`} className="underline hover:text-bulb">weekly recaps</Link> or the{" "}
          <Link href={`/yearbook/${year}`} className="underline hover:text-bulb">yearbook</Link>.
        </p>
      </Plain>
      <p className="mt-4">
        <Link href={`/awards/${year}/ceremony`} className="inline-block rounded-full bg-bulb px-5 py-2 font-semibold text-turf hover:opacity-90">
          Start the ceremony
        </Link>
      </p>

      <Section title="Season tally" note={<p className="mt-1 text-fog">Who won each award the most times. Ties are shown together.</p>}>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {tally.map((t) => (
            <div key={t.key} className="min-w-0 rounded-md border border-chalk/10 bg-pitch p-4">
              <p className="text-sm font-semibold text-bulb">{t.title}</p>
              {t.winners.length ? (
                <>
                  <p className="mt-1 flex flex-wrap gap-x-3 gap-y-1 break-words">
                    {t.winners.map((w) => (
                      <Chip key={w} id={w} />
                    ))}
                  </p>
                  <p className="num mt-1 text-sm text-fog">
                    {t.count} {t.count === 1 ? "week" : "weeks"}
                  </p>
                </>
              ) : (
                <p className="mt-1 text-sm text-fog">Not awarded yet.</p>
              )}
            </div>
          ))}
        </div>
        <div className="mt-4">
          <Scroll>
            <table className="tbl">
              <thead>
                <tr>
                  <th>Manager</th>
                  {tally.map((t) => (
                    <th key={t.key} className="num">{t.title}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[...new Set(tally.flatMap((t) => t.board.map((b) => b.ownerId)))]
                  .sort((x, y) => tally.reduce((s, t) => s + (t.board.find((b) => b.ownerId === y)?.count ?? 0), 0) - tally.reduce((s, t) => s + (t.board.find((b) => b.ownerId === x)?.count ?? 0), 0))
                  .map((id) => (
                    <tr key={id}>
                      <td><NameLink id={id} /></td>
                      {tally.map((t) => (
                        <td key={t.key} className="num">{t.board.find((b) => b.ownerId === id)?.count ?? 0}</td>
                      ))}
                    </tr>
                  ))}
              </tbody>
            </table>
          </Scroll>
        </div>
      </Section>

      <Section title="Week by week">
        {weeks.length === 0 && <p className="text-fog">No finished weeks yet.</p>}
        <div className="space-y-8">
          {weeks.map((w) => (
            <article key={w.week} className="rounded-lg border border-chalk/10 bg-pitch p-5">
              <h3 className="display text-3xl">
                Week {w.week} <span className="text-lg text-bulb">{w.label}</span>
              </h3>
              <ul className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {w.awards.map((a) => (
                  <li key={a.key} className="min-w-0 rounded-md border border-chalk/10 bg-turf/50 p-3">
                    <p className="text-sm font-semibold text-bulb">{a.title}</p>
                    <p className="mt-1 break-words font-semibold">{a.headline}</p>
                    <p className="mt-1 break-words text-sm text-fog">{a.detail}</p>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </Section>
    </>
  );
}
