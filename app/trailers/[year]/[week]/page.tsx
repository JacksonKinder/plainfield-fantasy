import Link from "next/link";
import { trailerGames, trailerWeeks } from "@/lib/awards";
import { PageTitle, Plain } from "@/components/ui";
import { TrailerPoster } from "@/components/TrailerPoster";

export const dynamicParams = false;
export function generateStaticParams() {
  return trailerWeeks().map((w) => ({ year: String(w.year), week: String(w.week) }));
}

export async function generateMetadata({ params }: { params: Promise<{ year: string; week: string }> }) {
  const { year, week } = await params;
  return { title: `${year} week ${week} trailers` };
}

export default async function TrailerWeek({ params }: { params: Promise<{ year: string; week: string }> }) {
  const { year, week } = await params;
  const games = trailerGames(Number(year), Number(week));
  const label = trailerWeeks().find((w) => w.year === Number(year) && w.week === Number(week))?.label;
  return (
    <>
      <PageTitle title={`${year} week ${week} trailers`} sub={label} />
      <p className="mt-2 text-fog">
        <Link href="/trailers" className="underline hover:text-bulb">All trailers</Link>
      </p>
      <Plain>
        <p>
          One poster per matchup. The all-time record, last 3 average and biggest wins only count games before this week, so a finished game
          does not spoil its own trailer. Win chance blends each team&apos;s regular season average with its last six weeks, and assumes weekly scores swing by at least 18 points.
        </p>
      </Plain>
      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
        {games.map((g) => (
          <TrailerPoster key={g.a.id} g={g} />
        ))}
      </div>
    </>
  );
}
