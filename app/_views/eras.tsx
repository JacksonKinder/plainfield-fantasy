import { manager } from "@/lib/league";
import { eras, ERA_POINTS } from "@/lib/narrative";
import { f1, rec } from "@/lib/format";
import { Chip, NameLink, Plain, PageTitle, Section, Takeaway } from "@/components/ui";

export const metadata = { title: "Eras" };

export default function Eras() {
  const list = eras();
  const years = list.flatMap((e) => e.seasons.map((s) => s.year));
  const P = ERA_POINTS;
  return (
    <>
      <PageTitle title="Eras" sub="League history in chapters, by who ran the league." />
      <Plain>
        <p>
          Each season's top manager earns points: {P.champion} for the title, {P.pfLeader} for leading in points, {P.eloLeader} for the best Elo
          rating, {P.topSeed} for the top seed. Back-to-back seasons for the same manager join into one era named after them.
        </p>
      </Plain>

      <Section title="Timeline">
        <div className="flex overflow-hidden rounded-md border border-chalk/10" role="img" aria-label="Eras shown as colored bands by season">
          {list.map((e) => (
            <div key={e.from} className="min-w-0 px-2 py-3 text-turf" style={{ flex: e.seasons.length, background: manager(e.top).color }}>
              <p className="num truncate text-xs font-semibold">{e.from === e.to ? e.from : `${e.from} to ${e.to}`}</p>
              <p className="truncate text-sm font-bold">{manager(e.top).name}</p>
            </div>
          ))}
        </div>
        <p className="mt-2 text-sm text-fog">
          {years.length} seasons, {list.length} {list.length === 1 ? "era" : "eras"}.
        </p>
      </Section>

      {list.map((e) => (
        <Section key={e.from} title={e.name} note={<p className="num mt-1 text-fog">{e.from === e.to ? e.from : `${e.from} to ${e.to}`}{e.ongoing ? " · ongoing" : ""}</p>}>
          <div className="rounded-md border-l-4 bg-pitch p-5" style={{ borderColor: manager(e.top).color }}>
            <p className="text-lg">
              <Chip id={e.top} />
            </p>
            <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
              {[
                ["Titles", String(e.titles)],
                ["Points leader", String(e.pfLeads)],
                ["Elo leader", String(e.eloLeads)],
                ["Top seed", String(e.topSeeds)],
                ["Record", rec(e.wins, e.losses, e.ties)],
              ].map(([k, v]) => (
                <li key={k}>
                  <p className="text-sm text-fog">{k}</p>
                  <p className="num display text-3xl">{v}</p>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-sm text-fog">Averaged {f1(e.ppg)} points a week during the era.</p>
            <ul className="mt-4 space-y-1 text-sm">
              {e.seasons.map((s) => (
                <li key={s.year} className="flex flex-wrap gap-x-3">
                  <span className="num font-semibold text-bulb">{s.year}</span>
                  <span>
                    Champion: {s.champion ? <NameLink id={s.champion} /> : <span className="text-fog">to be decided</span>}
                  </span>
                  <span>
                    Points leader: <NameLink id={s.pfLeader} />
                  </span>
                  <span>
                    Top seed: <NameLink id={s.topSeed} />
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </Section>
      ))}
      {list.length > 0 && (() => {
        const longest = [...list].sort((a, b) => b.seasons.length - a.seasons.length)[0];
        const owners = new Set(list.map((e) => e.top)).size;
        const current = list.find((e) => e.ongoing) ?? list.at(-1)!;
        return (
          <Takeaway
            points={[
              `${years.length} seasons split into ${list.length} ${list.length === 1 ? "era" : "eras"}, shared by ${owners} ${owners === 1 ? "manager" : "managers"}.`,
              longest.seasons.length > 1 && `The longest era belongs to ${manager(longest.top).name}: ${longest.seasons.length} seasons (${longest.from} to ${longest.to}).`,
              `${manager(current.top).name} owns the ${current.ongoing ? "current" : "latest"} era.`,
            ]}
          />
        );
      })()}
    </>
  );
}
