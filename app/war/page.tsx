import Link from "next/link";
import { getModel } from "@/lib/league";
import { warAllTime, warSeason } from "@/lib/value";
import { f1, f2 } from "@/lib/format";
import { NameLink, PageTitle, Plain, PlayerLink, Scroll, Section, YearTabs } from "@/components/ui";

export const metadata = { title: "Wins above replacement" };

export default function War() {
  const years = getModel().seasons.map((s) => s.year);
  const { careers, bestSeasons } = warAllTime();
  const positions = [...new Set(years.flatMap((y) => warSeason(y).replacement.map((r) => r.pos)))];
  return (
    <>
      <PageTitle title="Wins above replacement" sub="The players who won the most games for the teams that started them, all time." />
      <YearTabs base="/war" years={years} active={0} />
      <Plain>
        <p>
          <strong>WAR</strong> (wins above replacement) measures what a player added over a replacement-level player at his position, in the
          weeks he started a regular-season game. The weekly median game and the playoffs are not counted, so WAR is in head-to-head wins only.
        </p>
        <p>
          <strong>Replacement score.</strong> Each regular-season week we rank every player at a position who scored on any league roster that
          week, and take the R-th best score. R is 12 times the lineup slots for that position, plus that position&apos;s share of the
          season&apos;s flex starts times 12 times the flex slots (rounded), plus 1. Kickers and defenses use 13. A score of exactly 0 is left out
          of the ranking, since it is almost always a bye or an injury. When fewer than R players scored that week, the lowest score is used. The
          weekly values are averaged into one replacement score per position per season.
        </p>
        <p>
          <strong>WAR for a week.</strong> Take the team&apos;s real score and find the share of the other 11 teams&apos; scores that week it
          beats (a tie counts half). Then swap the player&apos;s points for the replacement score and do it again. The drop is his WAR for that
          week. Season and career WAR are sums over every week he started. A WAR of 1.00 is about one extra head-to-head win. Pick a season above
          for the full leaderboard and each manager&apos;s total.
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
    </>
  );
}
