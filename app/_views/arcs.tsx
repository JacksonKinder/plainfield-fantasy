import { manager } from "@/lib/league";
import { arcs, dynasties, type ArcKind } from "@/lib/narrative";
import { Chip, Plain, PageTitle, Section } from "@/components/ui";
import { RankSpark } from "@/components/NarrativeSpark";

export const metadata = { title: "Season arcs" };

const TAG: Record<ArcKind, string> = {
  comeback: "The comeback",
  collapse: "The collapse",
  cinderella: "The Cinderella",
  wire: "Wire to wire",
  pacesetter: "The pacesetter",
};

export default function Arcs() {
  const seasons = [...arcs()].reverse();
  const dyn = dynasties();
  return (
    <>
      <PageTitle title="Season arcs" sub="The storylines each season wrote for itself, found automatically in the weekly standings." />
      <Plain>
        <p>
          We replay the standings week by week and look for five shapes. The comeback is the playoff team that sat lowest after week 4. The
          collapse is the best team after week 4 that still missed the playoffs. The Cinderella is the lowest seed (bottom half of the playoff
          field) to win a playoff game, with the most wins first. Wire to wire means first place in every weekly standing; when nobody manages
          that, the pacesetter is whoever led at least half the weeks.
        </p>
        <p>Each line shows rank by week, with first place at the top. The dashed line is the playoff cut. A story only appears when the numbers back it up.</p>
      </Plain>

      {seasons.map((s) => (
        <Section key={s.year} title={`${s.year}`} note={!s.complete ? <p className="mt-1 text-sm text-fog">Season in progress. Playoff results so far.</p> : undefined}>
          {s.arcs.length ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {s.arcs.map((a) => (
                <article key={a.kind} className="rounded-md border border-chalk/10 bg-pitch p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-bulb">{TAG[a.kind]}</p>
                  <h3 className="display mt-1 text-xl leading-tight">{a.headline}</h3>
                  <div className="mt-2">
                    <Chip id={a.ownerId} />
                  </div>
                  <ul className="mt-2 space-y-0.5 text-sm text-fog">
                    {a.facts.map((f) => (
                      <li key={f} className="num">{f}</li>
                    ))}
                  </ul>
                  <div className="mt-3">
                    <RankSpark ranks={a.ranks} teams={s.teams} cutoff={s.playoffTeams} color={manager(a.ownerId).color} label={`${manager(a.ownerId).name} rank by week, ${s.year}`} />
                    <p className="num mt-1 text-xs text-fog">
                      Weeks {a.weeks[0]} to {a.weeks[a.weeks.length - 1]}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <p className="text-fog">No storyline cleared the bar this season.</p>
          )}
        </Section>
      ))}

      <Section title="Dynasty windows" note={<p className="mt-1 text-sm text-fog">Two or more seasons in a row reaching the semifinals.</p>}>
        {dyn.length ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {dyn.map((d) => (
              <article key={`${d.ownerId}-${d.years[0]}`} className="rounded-md border border-chalk/10 bg-pitch p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-bulb">Dynasty window</p>
                <h3 className="display mt-1 text-xl leading-tight">
                  {manager(d.ownerId).name} reaches the final four {d.years.length} years running
                </h3>
                <ul className="mt-2 space-y-0.5 text-sm text-fog">
                  <li className="num">
                    {d.years[0]} to {d.years[d.years.length - 1]}
                  </li>
                  <li className="num">Title games: {d.finals.length ? d.finals.join(", ") : "none"}</li>
                  <li className="num">Titles: {d.titles.length ? d.titles.join(", ") : "none"}</li>
                </ul>
                <div className="mt-3">
                  <RankSpark ranks={d.ranks} teams={12} color={manager(d.ownerId).color} label={`${manager(d.ownerId).name} regular season finish by year`} />
                  <p className="num mt-1 text-xs text-fog">
                    Regular season finish, {d.allYears[0]} to {d.allYears[d.allYears.length - 1]}
                  </p>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <p className="text-fog">Nobody has reached back-to-back semifinals yet.</p>
        )}
      </Section>
    </>
  );
}
