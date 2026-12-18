import Link from "next/link";
import { getModel, manager } from "@/lib/league";
import { rosterHistory, rosterHistoryParams } from "@/lib/roster-history";
import { RosterTimeline } from "@/components/RosterTimeline";
import { Chip, Plain, PageTitle, YearTabs } from "@/components/ui";

export const dynamicParams = false;
export function generateStaticParams() {
  return rosterHistoryParams();
}

export async function generateMetadata({ params }: { params: Promise<{ id: string; year: string }> }) {
  const { id, year } = await params;
  return { title: `${manager(decodeURIComponent(id)).name} ${year} roster timeline` };
}

export default async function RosterTimelinePage({ params }: { params: Promise<{ id: string; year: string }> }) {
  const { id: rawId, year: y } = await params;
  const id = decodeURIComponent(rawId);
  const year = Number(y);
  const h = rosterHistory(id, year);
  const years = getModel()
    .seasons.filter((s) => s.teams.some((t) => t.ownerId === id))
    .map((s) => s.year);
  return (
    <>
      <PageTitle title={h.teamName} sub={`The ${year} roster, week by week.`} />
      <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-2">
        <Chip id={id} />
        <span className="num font-semibold">{h.record}</span>
        <span className={h.finish === "Champion" ? "font-semibold text-bulb" : "text-fog"}>{h.finish}</span>
      </div>
      <YearTabs base={`/rosters/history/${encodeURIComponent(id)}`} years={years} active={year} />
      <Plain>
        <p>Press play, tap a week, or use the arrow keys. New players light up in orange, and the list of changes says how each one got there.</p>
      </Plain>
      <RosterTimeline history={h} />
      <p className="mt-8 text-sm text-fog">
        <Link href={`/teams/${encodeURIComponent(id)}/${year}`} className="text-bulb underline">
          Back to this team&apos;s {year} season
        </Link>
        {" · "}
        <Link href="/rosters/history" className="text-bulb underline">
          Every roster timeline
        </Link>
      </p>
    </>
  );
}
