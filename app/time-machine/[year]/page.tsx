import { getModel, manager, season } from "@/lib/league";
import { weekSnapshots } from "@/lib/series";
import { TimeMachine } from "@/components/TimeMachine";
import { Plain, PageTitle, YearTabs } from "@/components/ui";

export const dynamicParams = false;
export function generateStaticParams() {
  return getModel().seasons.map((s) => ({ year: String(s.year) }));
}

export async function generateMetadata({ params }: { params: Promise<{ year: string }> }) {
  const { year } = await params;
  return { title: `${year} time machine` };
}

export default async function TimeMachinePage({ params }: { params: Promise<{ year: string }> }) {
  const year = Number((await params).year);
  const m = getModel();
  const s = season(year);
  const snaps = weekSnapshots(year);
  const names = Object.fromEntries(Object.values(m.managers).map((x) => [x.id, { name: x.name, color: x.color }]));
  return (
    <>
      <PageTitle title={`${year} time machine`} sub="Scrub through the season and see the standings as they were." />
      <YearTabs base="/time-machine" years={m.seasons.map((x) => x.year)} active={year} />
      <Plain>
        <p>
          Drag the slider to any week. The table shows the standings at the end of that week, and the arrows show how far each team moved since the
          week before. The orange line is the playoff cutoff. Records include the bonus median game when the league uses one.
        </p>
      </Plain>
      <div className="mt-6">
        <TimeMachine snaps={snaps} names={names} cutoff={s.playoffTeams} />
      </div>
    </>
  );
}
