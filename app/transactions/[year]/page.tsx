import Link from "next/link";
import { getModel, manager } from "@/lib/league";
import { Plain, PageTitle, Section, YearTabs } from "@/components/ui";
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

      <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ["Trades", count("trade")],
          ["Waiver claims", count("waiver")],
          ["Free-agent adds", count("free agent")],
          ["Total moves", moves.length],
        ].map(([k, v]) => (
          <div key={k as string} className="rounded-md border border-chalk/10 bg-pitch p-3">
            <dt className="text-sm text-fog">{k}</dt>
            <dd className="display num mt-1 text-3xl">{v}</dd>
          </div>
        ))}
      </dl>
      {busiest.length > 0 && (
        <p className="mt-4 text-fog">
          Busiest managers: {busiest.map(([id, n], i) => (
            <span key={id}>
              {i > 0 && ", "}
              <strong className="text-chalk">{manager(id).name}</strong> ({n})
            </span>
          ))}
        </p>
      )}

      <Section title="Week by week">
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-6">
          {weeks.map(([w, list]) => (
            <li key={w}>
              <Link href={`/transactions/${year}/${w}`} className="block rounded-md border border-chalk/10 bg-pitch p-3 hover:border-bulb/60">
                <span className="text-sm text-fog">Week {w}</span>
                <span className="display num block text-2xl">{list.length}</span>
                <span className="text-xs text-fog">{list.some((x) => x.kind === "trade") ? "includes a trade" : "moves"}</span>
              </Link>
            </li>
          ))}
        </ul>
        {!moves.length && <p className="mt-4 text-fog">No moves recorded for this season.</p>}
      </Section>

      <Section title="Every trade">
        <MoveList moves={moves.filter((x) => x.kind === "trade")} empty="No trades this season." />
      </Section>
    </>
  );
}
