import Link from "next/link";
import { getModel, manager } from "@/lib/league";
import { Avatar, Plain, PageTitle, Section, YearTabs } from "@/components/ui";
import { Stats } from "@/components/Stats";
import { MoveList, movesByWeek } from "@/components/MoveList";

export const dynamicParams = false;
export function generateStaticParams() {
  return getModel().seasons.map((s) => ({ year: String(s.year) }));
}

export async function generateMetadata({ params }: { params: Promise<{ year: string }> }) {
  const { year } = await params;
  return { title: `${year} transactions` };
}

export default async function Transactions({ params }: { params: Promise<{ year: string }> }) {
  const year = Number((await params).year);
  const m = getModel();
  const moves = m.moves.filter((x) => x.season === year);
  const count = (k: string) => moves.filter((x) => x.kind === k).length;
  const byManager = new Map<string, number>();
  for (const mv of moves) for (const t of mv.teams) byManager.set(t.ownerId, (byManager.get(t.ownerId) ?? 0) + 1);
  const busiest = [...byManager.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3);
  const weeks = movesByWeek(moves);

  return (
    <>
      <PageTitle title={`${year} transactions`} sub="Every completed trade, waiver claim and free-agent add." />
      <YearTabs base="/transactions" years={m.seasons.map((s) => s.year)} active={year} />
      <Plain>
        <p>
          A <strong>trade</strong> swaps players (or draft picks) between two teams. A <strong>waiver</strong> claim is a bid for a free player
          that gets processed in priority order. A <strong>free agent</strong> add is grabbing a free player on the spot. Failed claims are not
          shown. Trades are listed in full below. Waiver claims and free-agent adds are split by week to keep pages
          quick: pick a week to see every move in it.
        </p>
      </Plain>

      <Stats items={[
          ["Trades", count("trade")],
          ["Waiver claims", count("waiver")],
          ["Free-agent adds", count("free agent")],
          ["Total moves", moves.length],
        ]} />
      {busiest.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <span className="fan">
            {busiest.map(([id]) => (
              <Link key={id} href={`/teams/${encodeURIComponent(id)}`} data-plain data-tip={manager(id).name} aria-label={manager(id).name} className="rounded-full">
                <Avatar id={id} size={36} />
              </Link>
            ))}
          </span>
          <p className="text-fog">
            Busiest: {busiest.map(([id, n]) => `${manager(id).name} (${n})`).join(", ")}
          </p>
        </div>
      )}

      <Section title="Week by week">
        <ul className="grid grid-cols-3 overflow-hidden rounded-md border border-chalk/10 bg-pitch/60 sm:grid-cols-6">
          {weeks.map(([w, list]) => {
            const trades = list.filter((x) => x.kind === "trade").length;
            return (
              <li key={w} className="-mb-px -mr-px border-b border-r border-chalk/10">
                <Link href={`/transactions/${year}/${w}`} className="block h-full px-4 py-3 hover:bg-chalk/10">
                  <span className="text-sm text-fog">Week {w}</span>
                  <span className="display num block text-2xl">{list.length}</span>
                  {trades > 0 && <span className="text-sm text-bulb">{trades} {trades === 1 ? "trade" : "trades"}</span>}
                </Link>
              </li>
            );
          })}
        </ul>
        {!moves.length && <p className="mt-4 text-fog">No moves recorded for this season.</p>}
      </Section>

      <Section title="Every trade">
        <MoveList moves={moves.filter((x) => x.kind === "trade")} empty="No trades this season." />
      </Section>
    </>
  );
}
