import { thisWeekInHistory } from "@/lib/fun";
import { f2 } from "@/lib/format";
import { Chip, Section } from "@/components/ui";

/** A card for the home page: what happened in this same week of each earlier season. */
export function WeekInHistory() {
  const { week, years } = thisWeekInHistory();
  if (!years.length) return null;
  return (
    <Section title="This week in Plainfield history">
      <ul className="divide-y divide-chalk/10 rounded-md border border-chalk/10 bg-pitch/60">
        {years.map((y) => {
          const margin = y.closest.wPts - y.closest.lPts;
          return (
            <li key={y.season} className="grid gap-x-6 gap-y-1 px-4 py-3 sm:grid-cols-[7rem_1fr]">
              <p className="display text-3xl text-bulb">
                {y.season}
                {y.stage && <span className="block text-sm font-sans font-semibold text-fog">{y.stage}</span>}
              </p>
              <div className="text-[0.95rem]">
                <p>
                  <span className="text-fog">Closest game:</span> <Chip id={y.closest.winner} /> <span className="num">{f2(y.closest.wPts)}</span> beat{" "}
                  <Chip id={y.closest.loser} /> <span className="num">{f2(y.closest.lPts)}</span>{" "}
                  <span className="text-fog">(by {f2(margin)})</span>
                </p>
                <p>
                  <span className="text-fog">Top score:</span> <Chip id={y.top.id} /> <span className="num">{f2(y.top.pts)}</span>
                </p>
              </div>
            </li>
          );
        })}
      </ul>
      <p className="mt-2 text-sm text-fog">Week {week} of every earlier season.</p>
    </Section>
  );
}
