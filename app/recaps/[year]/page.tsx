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

const topTeam = (w: ReturnType<typeof weeklyStories>[number]) => {
  const a = w.awards.find((x) => x.title === "Team of the week");
  return a ? `Top team: ${manager(a.who).name}` : "";
};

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
      <div className="mt-6 divide-y divide-chalk/10 rounded-lg border border-chalk/10 bg-pitch/60">
        {stories.map((w, k) => (
          <details key={w.week} open={k === 0} className="group px-5">
            <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 [&::-webkit-details-marker]:hidden">
              <h2 className="display shrink-0 whitespace-nowrap text-2xl group-open:text-4xl">Week {w.week}</h2>
              <span className="min-w-0 truncate text-sm text-fog">
                {[w.label, topTeam(w)].filter(Boolean).join(" · ")}
              </span>
              <span aria-hidden="true" className="ml-auto text-fog transition-transform group-open:rotate-90">&#9656;</span>
            </summary>
            <div className="pb-6">
            <p>
              <HearRecap
                text={`${year} season, week ${w.week}. ${[...w.paragraphs, ...w.awards.map((a) => `${a.title}: ${manager(a.who).name}. ${a.text}`)].join(" ")}`}
              />
            </p>
            <div className="mt-3 max-w-[68ch] space-y-3 leading-relaxed">
              {w.paragraphs.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
            <ul className="mt-5 grid gap-x-8 gap-y-4 border-t border-chalk/10 pt-4 sm:grid-cols-2 lg:grid-cols-3">
              {w.awards.map((a) => (
                <li key={a.title}>
                  <p className="text-sm font-semibold">{a.title}</p>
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
            </div>
          </details>
        ))}
        {!stories.length && <p className="text-fog">No finished weeks yet.</p>}
      </div>
    </>
  );
}
