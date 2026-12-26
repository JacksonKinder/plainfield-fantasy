import { whatIfScoring, SCENARIOS } from "@/lib/series";
import { getModel } from "@/lib/league";
import { Chip, Plain, PageTitle, Scroll } from "@/components/ui";

export const metadata = { title: "What-if scoring" };

export default function Scoring() {
  const r = whatIfScoring();
  const cur = getModel().current;
  if (!r) return <PageTitle title="What-if scoring" sub="NFL data has not been loaded yet. Run npm run fetch-nfl." />;
  const actual = new Map(cur.teams.map((t) => [t.ownerId, t]));
  return (
    <>
      <PageTitle title="What-if scoring" sub={`How the ${cur.year} standings change if the scoring rules were different.`} />
      <Plain>
        <p>
          Our league scores one point per catch (full PPR) and four points for a passing touchdown. What if it did not? We replay every regular-season
          game of {cur.year} with a different rule and recount the standings. Each column shows a team&apos;s rank and record under that rule, and
          the arrow shows how many spots it moves from the real standings. Teams full of pass catchers drop when catches count for less.
        </p>
      </Plain>
      <Scroll>
        <table className="tbl">
          <thead>
            <tr>
              <th>Manager</th>
              <th className="r">Real rank</th>
              {SCENARIOS.map((s) => (
                <th key={s.id} className="r" data-tip={s.blurb} data-tap aria-description={s.blurb}>
                  {s.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[...cur.teams].map((t) => (
              <tr key={t.ownerId}>
                <td>
                  <Chip id={t.ownerId} />
                </td>
                <td className="r num">
                  {t.rank} <span className="text-fog">({t.wins}-{t.losses})</span>
                </td>
                {SCENARIOS.map((s) => {
                  const x = r[s.id].find((q) => q.ownerId === t.ownerId)!;
                  const move = actual.get(t.ownerId)!.rank - x.rank;
                  return (
                    <td key={s.id} className="r num">
                      {x.rank} <span className="text-fog">({x.w}-{x.l})</span>{" "}
                      <span className={move > 0 ? "text-win" : move < 0 ? "text-loss" : "text-fog"}>{move > 0 ? `▲${move}` : move < 0 ? `▼${-move}` : "–"}</span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </Scroll>
      <Plain title="What the rules mean">
        <ul className="list-disc space-y-1 pl-5">
          {SCENARIOS.map((s) => (
            <li key={s.id}>
              <strong>{s.label}:</strong> {s.blurb}
            </li>
          ))}
        </ul>
        <p>
          Only quarterbacks, running backs, wide receivers, and tight ends are re-scored. Kickers and defenses stay as they were. Records include the
          bonus median game. Playoffs are not replayed.
        </p>
      </Plain>
    </>
  );
}
