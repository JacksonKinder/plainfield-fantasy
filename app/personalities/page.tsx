import { identityIds, identityOf, TRAITS } from "@/lib/identity";
import { manager } from "@/lib/league";
import { Chip, Plain, PageTitle, Section } from "@/components/ui";
import { Radar } from "@/components/charts";

export const metadata = { title: "Manager personalities" };

export default function Personalities() {
  const ids = identityIds();
  return (
    <>
      <PageTitle title="Manager personalities" sub="An archetype for every manager, picked from how they actually play." />
      <Plain>
        <p>
          Each manager is measured on six habits: waiver adds, trades, lineup efficiency, draft reach versus market ADP, week to week swings, and draft
          hits. We compare each habit to the rest of the league and give the archetype that stands out most. The label is relative: it is the habit
          where a manager differs most from the league, even when the gap is small. Radar charts run from the lowest manager in the league at the
          center to the highest at the edge, and a habit with no data sits halfway.
        </p>
      </Plain>
      <Section title="The league">
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {ids.map((id) => {
            const x = identityOf(id);
            return (
              <li key={id} className="min-w-0 rounded-lg border border-chalk/10 bg-pitch/60 p-4">
                <p className="break-words text-lg font-semibold">
                  <Chip id={id} />
                </p>
                <p className="display text-2xl text-bulb">{x.archetype.name}</p>
                <p className="text-sm text-fog">{x.archetype.blurb}</p>
                <div className="mx-auto mt-3 max-w-[240px]">
                  <Radar axes={TRAITS.map((t) => t.axis)} values={x.scaled} color={manager(id).color} size={240} label={`${manager(id).name} trait radar`} />
                </div>
                <dl className="mt-3 space-y-1 text-sm">
                  {x.evidence.map((e) => (
                    <div key={e.label} className="flex justify-between gap-3">
                      <dt className="min-w-0 break-words text-fog">{e.label}</dt>
                      <dd className="num shrink-0 text-right">
                        {e.value} <span className="text-fog">(avg {e.avg})</span>
                      </dd>
                    </div>
                  ))}
                </dl>
              </li>
            );
          })}
        </ul>
      </Section>
    </>
  );
}
