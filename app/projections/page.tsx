import { f1 } from "@/lib/format";
import { Chip, Plain, PageTitle, Scroll, Section } from "@/components/ui";
import { projMeta, projections } from "@/lib/projections";

export const metadata = { title: `Week ${projMeta.week} projections` };

const asOf = (iso: string) => new Date(iso).toLocaleString("en-US", { timeZone: "America/New_York", dateStyle: "medium", timeStyle: "short" });

export default function Projections() {
  const groups = projections();
  return (
    <>
      <PageTitle title={`Week ${projMeta.week} projections`} sub={`SmartDraftBoard's ${projMeta.scoring} projections, as of ${asOf(projMeta.asOf)} Eastern.`} />
      <Plain>
        <p>
          The top players at each position by SmartDraftBoard&apos;s projected points for week {projMeta.week}, in full PPR like this league.{" "}
          <strong>Floor</strong> and <strong>ceiling</strong> are its 25th and 75th percentiles: about one week in four lands below the floor and
          one in four above the ceiling. <strong>Expected</strong> knocks the projection down by the chance a player sits, so it only differs for
          injured players. <strong>Owner</strong> is the Plainfield manager rostering him as of {projMeta.rostersAsOf}; &quot;Not rostered&quot; means
          nobody had him. These are a model&apos;s numbers, not a promise, and kickers and defenses are not included.
        </p>
      </Plain>

      {groups.map(({ pos, rows }) => (
        <Section key={pos} title={pos}>
          <Scroll>
            <table className="tbl">
              <caption className="sr-only">{`Week ${projMeta.week} ${pos} projections`}</caption>
              <thead>
                <tr>
                  <th className="r">#</th>
                  <th>Player</th>
                  <th>Game</th>
                  <th className="r">Projected</th>
                  <th className="r">Expected</th>
                  <th className="r">Floor</th>
                  <th className="r">Ceiling</th>
                  <th>Owner</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.name}>
                    <td className="r num">{r.rank}</td>
                    <td>
                      <a href={r.url} className="font-semibold">
                        {r.name}
                      </a>{" "}
                      <span className="text-sm text-fog">{r.team}</span>
                      {r.injury && <span className="block text-xs text-loss">{r.injury}</span>}
                    </td>
                    <td className="text-fog">{r.opp}</td>
                    <td className="r num">{f1(r.points)}</td>
                    <td className="r num">{f1(r.expected)}</td>
                    <td className="r num text-fog">{f1(r.floor)}</td>
                    <td className="r num text-fog">{f1(r.ceiling)}</td>
                    <td>{r.ownerId ? <Chip id={r.ownerId} /> : <span className="text-fog">Not rostered</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Scroll>
        </Section>
      ))}

      <Section title="What is missing">
        <ul className="list-disc space-y-1 pl-5 text-fog">
          <li>{projMeta.completeness}</li>
          {projMeta.unavailable.map((u) => (
            <li key={u}>{u}</li>
          ))}
        </ul>
      </Section>

      <p className="mt-8 text-xs text-fog">
        {projMeta.attribution} Model: {projMeta.model}. Rosters via Muffed from Sleeper.{" "}
        {projMeta.links.map((l, i) => (
          <span key={l.url}>
            {i > 0 && " · "}
            <a className="underline" href={l.url}>
              {l.label}
            </a>
          </span>
        ))}
      </p>
    </>
  );
}
