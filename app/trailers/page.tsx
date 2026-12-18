import Link from "next/link";
import { trailerWeeks } from "@/lib/awards";
import { PageTitle, Plain, Section } from "@/components/ui";

export const metadata = { title: "Rivalry week trailers" };

export default function Trailers() {
  const weeks = trailerWeeks();
  const cur = weeks.find((w) => w.current);
  const years = [...new Set(weeks.map((w) => w.year))].sort((a, b) => b - a);
  return (
    <>
      <PageTitle title="Rivalry week trailers" sub="Every big matchup gets a movie poster." />
      <Plain>
        <p>
          Each trailer shows the all-time record between two managers, how they have scored lately, their win chance, and the last time they
          met. Win chance comes from a simple model of each team&apos;s average and weekly swings. Trailers exist for this week and for every
          playoff week. For the full picture of this week, see the <Link href="/preview" className="underline hover:text-bulb">preview</Link>; for
          every pair, the <Link href="/rivalry-center/rivalries" className="underline hover:text-bulb">rivalries</Link> page.
        </p>
      </Plain>
      {cur && (
        <Section title="Now showing">
          <Link href={`/trailers/${cur.year}/${cur.week}`} className="inline-block rounded-md border border-bulb bg-pitch px-5 py-4 hover:bg-turf">
            <span className="display text-3xl text-bulb">{cur.year} week {cur.week}</span>
            <span className="ml-3 text-fog">{cur.label}</span>
          </Link>
        </Section>
      )}
      <Section title="Playoff trailers">
        <div className="space-y-6">
          {years.map((y) => (
            <div key={y}>
              <h3 className="num text-xl font-semibold">{y}</h3>
              <ul className="mt-2 flex flex-wrap gap-2">
                {weeks.filter((w) => w.year === y).map((w) => (
                  <li key={w.week}>
                    <Link href={`/trailers/${w.year}/${w.week}`} className="block rounded-md border border-chalk/20 px-3 py-2 text-sm hover:border-bulb hover:text-bulb">
                      Week {w.week} <span className="text-fog">{w.label}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Section>
    </>
  );
}
