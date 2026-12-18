import { timeline } from "@/lib/lists";
import { Plain, PageTitle } from "@/components/ui";

const tag: Record<string, string> = { league: "League", title: "Champion", join: "New face", leave: "Departure", record: "Record", trade: "Trade" };

export const metadata = { title: "League timeline" };

export default function Timeline() {
  const ev = timeline();
  const years = [...new Set(ev.map((e) => e.year))].sort((a, b) => b - a);
  return (
    <>
      <PageTitle title="League timeline" sub="The story of Plainfield Fantasy, year by year." />
      <Plain>
        <p>
          This is the league&apos;s history in order: when managers joined or left, every champion, the biggest trade of each year, and each time a
          league record was broken. It is built from the data, so it updates itself.
        </p>
      </Plain>
      <div className="mt-8 space-y-10">
        {years.map((y) => (
          <section key={y} className="grid grid-cols-1 gap-4 sm:grid-cols-[6rem_1fr]">
            <h2 className="display num text-5xl text-bulb">{y}</h2>
            <ul className="space-y-2 border-l border-chalk/15 pl-5">
              {ev
                .filter((e) => e.year === y)
                .map((e, i) => (
                  <li key={i} className="relative">
                    <span className="absolute -left-[1.55rem] top-2 h-2 w-2 rounded-full bg-bulb" />
                    <span className="mr-2 rounded bg-chalk/10 px-2 py-0.5 text-xs font-semibold">{tag[e.kind]}</span>
                    {e.text}
                  </li>
                ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
