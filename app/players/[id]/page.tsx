import { manager } from "@/lib/league";
import { playerIndex } from "@/lib/lists";
import { hasNfl, playerLine } from "@/lib/nfl";
import { f1, signed } from "@/lib/format";
import { Chip, Plain, PageTitle, Scroll, Section } from "@/components/ui";
import { UsageTable } from "@/components/usage";

export const dynamicParams = false;
export function generateStaticParams() {
  return [...playerIndex().values()].filter((p) => p.weeksRostered > 0).map((p) => ({ id: p.pid }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const p = playerIndex().get((await params).id);
  return { title: p ? `${p.name} (${p.pos})` : "Player" };
}

export default async function PlayerPage({ params }: { params: Promise<{ id: string }> }) {
  const id = (await params).id;
  const p = playerIndex().get(id)!;
  const line = hasNfl() ? playerLine(id) : null;
  return (
    <>
      <PageTitle title={p.name} sub={`${p.pos}${p.team && p.team !== "FA" ? ` · ${p.team}` : ""}`} />
      <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ["Points as a starter", f1(p.startedPts)],
          ["Total points on rosters", f1(p.totalPts)],
          ["Starts", String(p.weeksStarted)],
          ["Different owners", String(p.owners.length)],
        ].map(([k, v]) => (
          <div key={k} className="rounded-md border border-chalk/10 bg-pitch p-3">
            <dt className="text-sm text-fog">{k}</dt>
            <dd className="display num mt-1 text-3xl">{v}</dd>
          </div>
        ))}
      </dl>
      <Plain>
        <p>
          This is {p.name}&apos;s record in our league. <strong>Points as a starter</strong> only counts weeks he was in a manager&apos;s starting
          lineup. <strong>Total points on rosters</strong> also counts weeks he sat on a bench. Everything uses this league&apos;s scoring.
        </p>
      </Plain>

      {p.best && (
        <p className="mt-2 text-fog">
          Best game: <span className="num font-semibold text-bulb">{f1(p.best.pts)}</span> points for {manager(p.best.ownerId).name}, {p.best.season} week{" "}
          {p.best.week}.
        </p>
      )}

      <Section title="Season by season">
        <Scroll>
          <table className="tbl">
            <thead>
              <tr>
                <th>Year</th>
                <th className="r">Regular-season points</th>
                <th className="r">Points as a starter</th>
                <th>Owner(s)</th>
              </tr>
            </thead>
            <tbody>
              {p.seasons.map((s) => (
                <tr key={s.year}>
                  <td className="num">{s.year}</td>
                  <td className="r num">{f1(s.pts)}</td>
                  <td className="r num font-semibold">{f1(s.startedPts)}</td>
                  <td className="!whitespace-normal">
                    <span className="flex flex-wrap gap-x-4 gap-y-1">
                      {s.owners.map((o) => (
                        <span key={o.ownerId}>
                          <Chip id={o.ownerId} /> <span className="text-fog">({o.weeks} wk)</span>
                        </span>
                      ))}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Scroll>
      </Section>

      {p.drafted.length > 0 && (
        <Section title="Draft history">
          <ul className="space-y-1">
            {p.drafted.map((d) => (
              <li key={d.year}>
                {d.year}: round {d.round}, pick #{d.pick} by <Chip id={d.ownerId} />
              </li>
            ))}
          </ul>
        </Section>
      )}

      {p.moves.length > 0 && (
        <Section title="Every move">
          <ul className="divide-y divide-chalk/10 rounded-md border border-chalk/10 bg-pitch/60">
            {p.moves.map((mv, i) => (
              <li key={i} className="px-4 py-2 text-sm">
                <span className="num text-fog">
                  {mv.season} week {mv.week}
                </span>{" "}
                <Chip id={mv.ownerId} /> {mv.kind}
              </li>
            ))}
          </ul>
        </Section>
      )}

      {line && (
        <Section title="This season in the NFL">
          <UsageTable rows={[line]} />
          <Plain>
            <p>
              Real NFL usage for the current season, from nflverse. Expected points and over / under are explained on the Regression radar page
              ({signed(line.gapPg)} points a game over expectation for {p.name}).
            </p>
          </Plain>
        </Section>
      )}
    </>
  );
}
