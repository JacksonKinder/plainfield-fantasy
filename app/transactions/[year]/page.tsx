import { getModel, manager } from "@/lib/league";
import { when } from "@/lib/format";
import { Chip, NameLink, Plain, PageTitle, YearTabs } from "@/components/ui";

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

  return (
    <>
      <PageTitle title={`${year} transactions`} sub="Every completed trade, waiver claim and free-agent add." />
      <YearTabs base="/transactions" years={m.seasons.map((s) => s.year)} active={year} />
      <Plain>
        <p>
          A <strong>trade</strong> swaps players (or draft picks) between two teams. A <strong>waiver</strong> claim is a bid for a free player
          that gets processed in priority order. A <strong>free agent</strong> add is grabbing a free player on the spot. Failed claims are not
          shown.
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

      <ul className="mt-6 divide-y divide-chalk/10 rounded-md border border-chalk/10 bg-pitch/60">
        {moves.map((mv, i) => (
          <li key={i} className="px-4 py-3 text-[0.95rem]">
            <p className="flex flex-wrap items-center gap-2">
              <span className={`rounded px-2 py-0.5 text-xs font-bold ${mv.kind === "trade" ? "bg-bulb text-turf" : "bg-chalk/10"}`}>{mv.kind}</span>
              <span className="text-fog">
                {when(mv.when)} · week {mv.week}
              </span>
            </p>
            <div className={`mt-2 grid gap-3 ${mv.teams.length > 1 ? "sm:grid-cols-2" : ""}`}>
              {mv.teams.map((t) => (
                <div key={t.rosterId}>
                  <p className="font-semibold">
                    <NameLink id={t.ownerId} />
                  </p>
                  {t.gets.length > 0 && <p className="text-win">+ {t.gets.join(", ")}</p>}
                  {t.gives.length > 0 && <p className="text-loss">− {t.gives.join(", ")}</p>}
                </div>
              ))}
            </div>
          </li>
        ))}
        {!moves.length && <li className="px-4 py-6 text-fog">No moves recorded for this season.</li>}
      </ul>
    </>
  );
}
