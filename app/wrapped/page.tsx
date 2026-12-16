import Link from "next/link";
import { getModel, manager } from "@/lib/league";
import { Plain, PageTitle } from "@/components/ui";

export const metadata = { title: "Wrapped" };

export default function WrappedIndex() {
  const m = getModel();
  const ids = Object.keys(m.managers).filter((id) => manager(id).active);
  return (
    <>
      <PageTitle title="Wrapped" sub="Your season in ten cards." />
      <Plain>
        <p>
          Wrapped is a story about one manager&apos;s season: the record, the best week, the star player, the best pickup, the trades, the luck, and
          the rivals. Pick a manager and a year. Scroll down to move through the cards.
        </p>
      </Plain>
      <div className="mt-8 space-y-3">
        {ids.map((id) => (
          <div key={id} className="flex flex-wrap items-center gap-3 rounded-md border border-chalk/10 bg-pitch/60 px-4 py-3">
            <span className="w-40 font-semibold" style={{ color: manager(id).color }}>
              {manager(id).name}
            </span>
            {m.seasons
              .filter((s) => s.teams.some((t) => t.ownerId === id))
              .map((s) => (
                <Link key={s.year} href={`/wrapped/${encodeURIComponent(id)}/${s.year}`} className="num rounded-full border border-chalk/20 px-3 py-1 text-sm font-semibold hover:border-bulb hover:text-bulb">
                  {s.year}
                </Link>
              ))}
          </div>
        ))}
      </div>
    </>
  );
}
