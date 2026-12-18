import { manager } from "@/lib/league";
import { arcs, dynasties, type ArcKind } from "@/lib/narrative";
import { Chip, Plain, PageTitle, Section, Takeaway } from "@/components/ui";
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
      <PageTitle title="Season arcs" sub="The storylines each season wrote, found in the weekly standings." />
      <Plain>
        <p>
          We replay the standings week by week. A <strong>comeback</strong> is the playoff team that sat lowest after week 4. A{" "}
          <strong>collapse</strong> is the best team after week 4 that missed the playoffs. A <strong>Cinderella</strong> is a bottom-half playoff seed that
          won a playoff game. <strong>Wire to wire</strong> is first place every week; if nobody did that, the <strong>pacesetter</strong> led at least
          half the weeks. Lines show rank by week, with the playoff cut dashed.
        </p>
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
      {(() => {
        const all = seasons.flatMap((s) => s.arcs);
        const by = (k: ArcKind) => all.filter((a) => a.kind === k);
        const tally = new Map<string, number>();
        for (const a of all) tally.set(a.ownerId, (tally.get(a.ownerId) ?? 0) + 1);
        const star = [...tally].sort((a, b) => b[1] - a[1])[0];
        return (
          <Takeaway
            points={[
              `${all.length} storylines across ${seasons.length} seasons: ${by("comeback").length} ${by("comeback").length === 1 ? "comeback" : "comebacks"}, ${by("collapse").length} ${by("collapse").length === 1 ? "collapse" : "collapses"}, ${by("cinderella").length} Cinderella ${by("cinderella").length === 1 ? "run" : "runs"}.`,
              star && star[1] > 1 && `${manager(star[0]).name} has been part of the most storylines (${star[1]}).`,
              dyn.length > 0 && `${dyn.length} ${dyn.length === 1 ? "dynasty window has" : "dynasty windows have"} opened, with ${manager(dyn[0].ownerId).name} reaching the final four ${dyn[0].years.length} years running.`,
            ]}
          />
        );
      })()}
    </>
  );
}
