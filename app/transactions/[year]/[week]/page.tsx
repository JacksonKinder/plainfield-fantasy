import Link from "next/link";
import { getModel } from "@/lib/league";
import { Plain, PageTitle } from "@/components/ui";
import { MoveList, movesByWeek } from "@/components/MoveList";

export const dynamicParams = false;
export function generateStaticParams() {
  const m = getModel();
  return m.seasons.flatMap((s) => movesByWeek(m.moves.filter((x) => x.season === s.year)).map(([w]) => ({ year: String(s.year), week: String(w) })));
}

export async function generateMetadata({ params }: { params: Promise<{ year: string; week: string }> }) {
  const { year, week } = await params;
  return { title: `${year} transactions, week ${week}` };
}

export default async function WeekTransactions({ params }: { params: Promise<{ year: string; week: string }> }) {
  const p = await params;
  const year = Number(p.year), week = Number(p.week);
  const weeks = movesByWeek(getModel().moves.filter((x) => x.season === year));
  const i = weeks.findIndex(([w]) => w === week);
  const moves = weeks[i]?.[1] ?? [];
  const prev = weeks[i - 1]?.[0], next = weeks[i + 1]?.[0];

  return (
    <>
      <PageTitle title={`${year} transactions, week ${week}`} sub={`${moves.length} completed ${moves.length === 1 ? "move" : "moves"} this week.`} />
      <div className="mt-4 flex flex-wrap gap-4 text-sm" role="navigation" aria-label="Weeks">
        <Link href={`/transactions/${year}`} className="text-bulb underline">All of {year}</Link>
        {prev != null && <Link href={`/transactions/${year}/${prev}`} className="text-bulb underline">Week {prev}</Link>}
        {next != null && <Link href={`/transactions/${year}/${next}`} className="text-bulb underline">Week {next}</Link>}
      </div>
      <Plain>
        <p>
          Every trade, waiver claim and free-agent add that went through in week {week} of {year}. Green is what a team got, red is what it gave
          up. Failed claims are not shown.
        </p>
      </Plain>
      <MoveList moves={moves} empty="No moves this week." />
    </>
  );
}
