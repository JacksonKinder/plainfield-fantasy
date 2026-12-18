import { getModel, manager } from "@/lib/league";
import { HearRecap } from "@/components/HearRecap";
import { weeklyStories } from "@/lib/stories";
import { Chip, Plain, PageTitle, YearTabs } from "@/components/ui";

export const dynamicParams = false;
export function generateStaticParams() {
  return getModel().seasons.map((s) => ({ year: String(s.year) }));
}

export async function generateMetadata({ params }: { params: Promise<{ year: string }> }) {
  const { year } = await params;
  return { title: `${year} weekly recaps` };
}

export default async function Recaps({ params }: { params: Promise<{ year: string }> }) {
  const year = Number((await params).year);
  const stories = weeklyStories(year);
  return (
    <>
      <PageTitle title={`${year} weekly recaps`} sub="What happened each week, with awards and a little trash talk." />
      <YearTabs base="/recaps" years={getModel().seasons.map((s) => s.year)} active={year} />
      <Plain>
        <p>
          Every finished week gets a short recap written automatically from the real scores and lineups. Nothing is made up: each sentence is
          built from a number in the data. The awards are handed out by the numbers too. The banter is meant to be friendly. If a manager
          shows up in the Lineup regret or Bad beat award, it means the data caught them that week.
        </p>
      </Plain>
      <div className="mt-8 space-y-10">
        {stories.map((w) => (
          <article key={w.week} className="rounded-lg border border-chalk/10 bg-pitch p-6">
            <h2 className="display text-4xl">
              Week {w.week} <span className="text-xl text-bulb">{w.label}</span>
            </h2>
            <p className="mt-2">
              <HearRecap
                text={`${year} season, week ${w.week}. ${[...w.paragraphs, ...w.awards.map((a) => `${a.title}: ${manager(a.who).name}. ${a.text}`)].join(" ")}`}
              />
            </p>
            <div className="mt-3 max-w-[68ch] space-y-3 leading-relaxed">
              {w.paragraphs.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
            <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {w.awards.map((a) => (
                <li key={a.title} className="rounded-md border border-chalk/10 bg-turf/50 p-3">
                  <p className="text-sm font-semibold text-bulb">{a.title}</p>
                  <p className="mt-1">
                    <Chip id={a.who} />
                  </p>
                  <p className="mt-1 text-sm text-fog">{a.text}</p>
                </li>
              ))}
            </ul>
            {w.banter.length > 0 && (
              <div className="mt-5 border-t border-chalk/10 pt-4">
                <p className="mb-1 font-semibold text-fog">Banter</p>
                <ul className="list-disc space-y-1 pl-5 text-[0.95rem] text-chalk/90">
                  {w.banter.map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
              </div>
            )}
          </article>
        ))}
        {!stories.length && <p className="text-fog">No finished weeks yet.</p>}
      </div>
    </>
  );
}
