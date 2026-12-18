import Link from "next/link";
import { getModel } from "@/lib/league";
import { warAllTime, warSeason } from "@/lib/value";
import { f1, f2 } from "@/lib/format";
import { NameLink, PageTitle, Plain, PlayerLink, Scroll, Section, Takeaway, YearTabs } from "@/components/ui";

export const metadata = { title: "Wins above replacement" };

export default function War() {
  const years = getModel().seasons.map((s) => s.year);
  const { careers, bestSeasons } = warAllTime();
  const positions = [...new Set(years.flatMap((y) => warSeason(y).replacement.map((r) => r.pos)))];
  return (
    <>
      <PageTitle title="Wins above replacement" sub="The players who won the most games for the teams that started them." />
      <YearTabs base="/war" years={years} active={0} />
      <Plain>
        <p>
          <strong>WAR</strong> (wins above replacement) is the head-to-head wins a player added over a replacement-level player at his position, in
          the regular-season weeks he started. A WAR of 1.00 is about one extra win. Median games and playoffs are not counted.
        </p>
        <p>
          The <strong>replacement score</strong> is the average of a typical waiver-wire starter at that position and season. For each week we find
          the share of the other 11 teams&apos; scores the team beat, swap in the replacement score, and the drop is his WAR for that week.
        </p>
      </Plain>

      <Section title="Career leaders">
        <Scroll>
          <table className="tbl">
            <thead>
              <tr>
                <th>#</th>
                <th>Player</th>
                <th>Seasons started</th>
                <th className="r">Starts</th>
                <th className="r">Points</th>
                <th className="r">WAR</th>
                <th className="r">WAR per start</th>
              </tr>
            </thead>
            <tbody>
              {careers.slice(0, 30).map((c, i) => (
                <tr key={c.pid}>
                  <td className="num text-fog">{i + 1}</td>
                  <td>
                    <PlayerLink pid={c.pid} name={c.name} pos={c.pos} />
                  </td>
                  <td className="num text-sm text-fog">{c.seasons.join(", ")}</td>
                  <td className="r num">{c.starts}</td>
                  <td className="r num">{f1(c.points)}</td>
                  <td className="r num font-semibold text-win">{f2(c.war)}</td>
                  <td className="r num text-fog">{f2(c.perStart)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Scroll>
        <Plain>
          <p>The top 30 by career WAR. Each season&apos;s WAR uses that season&apos;s own replacement scores, then the seasons are added up.</p>
        </Plain>
      </Section>

      <Section title="Best single seasons">
        <Scroll>
          <table className="tbl">
            <thead>
              <tr>
                <th>#</th>
                <th>Player</th>
                <th>Season</th>
                <th>Started by</th>
                <th className="r">Starts</th>
                <th className="r">Points</th>
                <th className="r">WAR</th>
              </tr>
            </thead>
            <tbody>
              {bestSeasons.slice(0, 25).map((r, i) => (
                <tr key={`${r.year}-${r.pid}`}>
                  <td className="num text-fog">{i + 1}</td>
                  <td>
                    <PlayerLink pid={r.pid} name={r.name} pos={r.pos} />
                  </td>
                  <td className="num">
                    <Link href={`/war/${r.year}`} className="hover:text-bulb">
                      {r.year}
                    </Link>
                  </td>
                  <td className="text-sm">
                    {r.managers.map((id, j) => (
                      <span key={id}>
                        {j > 0 && ", "}
                        <NameLink id={id} />
                      </span>
                    ))}
                  </td>
                  <td className="r num">{r.starts}</td>
                  <td className="r num">{f1(r.points)}</td>
                  <td className="r num font-semibold text-win">{f2(r.war)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Scroll>
      </Section>

      <Section title="Replacement scores by season">
        <Scroll>
          <table className="tbl">
            <thead>
              <tr>
                <th>Season</th>
                {positions.map((p) => (
                  <th key={p} className="r">
                    {p}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {years.map((y) => {
                const repl = new Map(warSeason(y).replacement.map((r) => [r.pos, r]));
                return (
                  <tr key={y}>
                    <td className="num font-semibold">
                      <Link href={`/war/${y}`} className="hover:text-bulb">
                        {y}
                      </Link>
                    </td>
                    {positions.map((p) => {
                      const r = repl.get(p);
                      return (
                        <td key={p} className="r num">
                          {r ? f2(r.score) : "-"} {r && <span className="text-xs text-fog">#{r.rank}</span>}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Scroll>
        <Plain>
          <p>
            The replacement score for each position and season, with the rank R it was taken from. Defenses have no lineup slot from 2024 on, so
            that column is empty for those seasons.
          </p>
        </Plain>
      </Section>
      {careers.length > 0 && (() => {
        const c = careers[0];
        const b = bestSeasons[0];
        const pos = ["QB", "RB", "WR", "TE"].map((p) => [p, careers.slice(0, 20).filter((x) => x.pos === p).length] as const).sort((x, y) => y[1] - x[1])[0];
        return (
          <Takeaway
            points={[
              `${c.name} (${c.pos}) has won the most games for his teams: ${f1(c.war)} wins above replacement over ${c.starts} starts.`,
              b && `The best single season was ${b.name} in ${b.year}, at ${f1(b.war)} wins above replacement.`,
              pos && pos[1] > 0 && `${pos[0]}s make up ${pos[1]} of the top 20 careers.`,
              "A player's WAR is small compared with a whole team's record: no single player wins more than a few games a season.",
            ]}
          />
        );
      })()}
    </>
  );
}
