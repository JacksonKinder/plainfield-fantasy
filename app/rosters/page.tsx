import { manager } from "@/lib/league";
import { positionStrength } from "@/lib/series";
import { Radar } from "@/components/charts";
import { Chip, Plain, PageTitle, Scroll, Section } from "@/components/ui";

export const metadata = { title: "Roster strength" };

export default function Rosters() {
  const rows = positionStrength();
  if (!rows.length) return <PageTitle title="Roster strength" sub="NFL data has not been loaded yet. Run npm run fetch-nfl." />;
  const axes = ["QB", "RB", "WR", "TE", "FLEX"] as const;
  const keys = ["qb", "rb", "wr", "te", "flex"] as const;
  const max = Object.fromEntries(keys.map((k) => [k, Math.max(...rows.map((r) => r[k]))]));
  const shade = (rank: number) => `rgb(${rank <= 4 ? "84 197 133" : rank >= 9 ? "232 100 79" : "236 232 218"} / ${rank <= 4 ? (5 - rank) * 0.1 : rank >= 9 ? (rank - 8) * 0.1 : 0.04})`;
  return (
    <>
      <PageTitle title="Roster strength" sub="Where every team is strong and where it is thin." />
      <Plain>
        <p>
          For each team we take its best starters at every position (QB, 2 RB, 2 WR, TE, and 2 FLEX) and add up their points a game this season. The
          table shows the total at each spot and where that ranks in the league: green is a top-four unit, red is a bottom-four unit. The shapes below
          are the same numbers as pictures. A big, even shape is a balanced team. A lopsided one is strong in one place and weak in another. Kickers and
          defenses are not included.
        </p>
      </Plain>
      <Scroll>
        <table className="tbl">
          <thead>
            <tr>
              <th>Team</th>
              {axes.map((a) => (
                <th key={a} className="r">
                  {a}
                </th>
              ))}
              <th className="r">Total</th>
              <th className="r">Injured</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.ownerId}>
                <td>
                  <Chip id={r.ownerId} />
                </td>
                {keys.map((k) => (
                  <td key={k} className="r num" style={{ background: shade(r.ranks[k]) }}>
                    {r[k].toFixed(1)} <span className="text-xs text-fog">#{r.ranks[k]}</span>
                  </td>
                ))}
                <td className="r num font-semibold">
                  {r.total.toFixed(1)} <span className="text-xs text-fog">#{r.ranks.total}</span>
                </td>
                <td className={`r num ${r.injured ? "text-loss" : "text-fog"}`}>{r.injured}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Scroll>
      <Section title="The shapes">
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {rows.map((r) => (
            <li key={r.ownerId} className="rounded-md border border-chalk/10 bg-pitch/60 p-3 text-center">
              <Radar axes={[...axes]} values={keys.map((k) => r[k] / max[k])} color={manager(r.ownerId).color} label={`${manager(r.ownerId).name} position strength`} />
              <p className="mt-1 text-sm font-semibold">{manager(r.ownerId).name}</p>
            </li>
          ))}
        </ul>
        <Plain>
          <p>Each axis is scaled so the strongest team in the league at that position reaches the outer ring.</p>
        </Plain>
      </Section>
    </>
  );
}
