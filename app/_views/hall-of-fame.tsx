import { hallOfFame, HOF } from "@/lib/narrative";
import { rec } from "@/lib/format";
import { Chip, Plain, PageTitle, Scroll, Section, Takeaway } from "@/components/ui";
import { manager } from "@/lib/league";

export const metadata = { title: "Hall of fame" };

export default function HallOfFame() {
  const { classes, waiting } = hallOfFame();
  return (
    <>
      <PageTitle title="Hall of fame" sub="The managers who have done enough to be enshrined." />
      <Plain>
        <p>
          Points: title {HOF.title}, runner-up {HOF.runnerUp}, top seed {HOF.topSeed}, playoff trip {HOF.playoffs}, winning season {HOF.winning}. A
          manager is inducted the first season they reach {HOF.threshold} points with {HOF.minSeasons}+ finished seasons.
        </p>
      </Plain>

      {classes.length === 0 && <p className="mt-8 text-fog">Nobody has reached the bar yet.</p>}

      {classes.map((c) => (
        <Section key={c.year} title={`Class of ${c.year}`}>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {c.members.map((r) => (
                <article key={r.ownerId} className="rounded-lg border border-bulb/50 bg-pitch p-5">
                  <p className="text-lg">
                    <Chip id={r.ownerId} />
                  </p>
                  <p className="num mt-1 text-sm text-fog">
                    {r.points} points · {rec(r.wins, r.losses, r.ties)} · {r.seasons} seasons
                  </p>
                  <blockquote className="mt-3 border-l-2 border-bulb/60 pl-3 italic leading-relaxed">{r.speech}</blockquote>
                </article>
              ))}
          </div>
        </Section>
      ))}

      <Section title="On the ballot">
        <Scroll>
          <table className="tbl">
            <thead>
              <tr>
                <th>Manager</th>
                <th className="r">Points</th>
                <th>Progress</th>
                <th className="r">Titles</th>
                <th className="r">Runner-up</th>
                <th className="r">Top seeds</th>
                <th className="r">Playoffs</th>
                <th className="r">Seasons</th>
              </tr>
            </thead>
            <tbody>
              {waiting.map((r) => (
                <tr key={r.ownerId} className={r.active ? "" : "opacity-60"}>
                  <td>
                    <Chip id={r.ownerId} />
                  </td>
                  <td className="r num">{r.points}</td>
                  <td>
                    <div className="h-2 w-32 overflow-hidden rounded bg-chalk/10" aria-label={`${r.points} of ${HOF.threshold} points`}>
                      <div className="h-full bg-bulb" style={{ width: `${Math.min(100, (r.points / HOF.threshold) * 100)}%` }} />
                    </div>
                  </td>
                  <td className="r num">{r.titleYears.length}</td>
                  <td className="r num">{r.runnerUpYears.length}</td>
                  <td className="r num">{r.topSeedYears.length}</td>
                  <td className="r num">{r.playoffs}</td>
                  <td className="r num">{r.seasons}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Scroll>
      </Section>
      {(() => {
        const inducted = classes.flatMap((c) => c.members);
        const next = waiting.filter((r) => r.active)[0];
        return (
          <Takeaway
            points={[
              inducted.length ? `${inducted.length} ${inducted.length === 1 ? "manager has" : "managers have"} made the hall of fame: ${inducted.map((r) => manager(r.ownerId).name).join(", ")}.` : "Nobody has reached the bar yet.",
              next && `${manager(next.ownerId).name} is closest among current managers, with ${next.points} of ${HOF.threshold} points.`,
            ]}
          />
        );
      })()}
    </>
  );
}
