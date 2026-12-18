import { manager } from "@/lib/league";
import { eras, ERA_POINTS } from "@/lib/narrative";
import { f1, rec } from "@/lib/format";
import { Chip, NameLink, Plain, PageTitle, Section } from "@/components/ui";

export const metadata = { title: "Eras" };

export default function Eras() {
  const list = eras();
  const years = list.flatMap((e) => e.seasons.map((s) => s.year));
  const P = ERA_POINTS;
  return (
    <>
      <PageTitle title="Eras" sub="League history split into chapters, by who ran the league at the time." />
      <Plain>
        <p>
          Each season gets a top manager. A title is worth {P.champion} points, leading the league in points {P.pfLeader}, finishing the season
          with the best Elo rating {P.eloLeader}, and earning the top seed {P.topSeed}. The manager with the most points owns that season.
          Back-to-back seasons owned by the same manager join into one era, and the era is named after them.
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
    </>
  );
}
