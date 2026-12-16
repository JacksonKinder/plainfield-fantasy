import Link from "next/link";
import { greatestGames, DRAMA_MAX } from "@/lib/insights";
import { f1, f2 } from "@/lib/format";
import { Chip, Plain, PageTitle, Scroll, Section } from "@/components/ui";

export const metadata = { title: "Greatest games" };

export default function GreatestGames() {
  const games = greatestGames();
  return (
    <>
      <PageTitle title="Greatest games" sub="The 25 most dramatic games in league history, ranked by a drama score out of 100." />
      <Plain>
        <p>
          The <strong>drama score</strong> adds five parts. Each one comes straight from the box score and the standings, so you can check any game
          yourself:
        </p>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <strong>Closeness, up to {DRAMA_MAX.close}.</strong> {DRAMA_MAX.close} points for a tie, falling in a straight line to 0 at a 30 point margin.
          </li>
          <li>
            <strong>Shootout, up to {DRAMA_MAX.points}.</strong> How the two scores added together rank against every game ever played.
          </li>
          <li>
            <strong>Stakes, up to {DRAMA_MAX.stakes}.</strong> Championship 25, semifinal 18, wild card 12, third place 5, fifth place 3, regular season 0.
          </li>
          <li>
            <strong>Upset, up to {DRAMA_MAX.upset}.</strong> Playoff games only. The winner finished lower in the regular season standings than the loser,
            and the score grows with the gap (5 places or more is the full {DRAMA_MAX.upset}).
          </li>
          <li>
            <strong>Rivalry, up to {DRAMA_MAX.rivalry}.</strong> Many earlier meetings that were split close to evenly. Eight or more earlier games with an even
            split is the full {DRAMA_MAX.rivalry}.
          </li>
        </ul>
        <p>Median games, consolation games, and third and fifth place games are not eligible. Open any game for the lineup replay.</p>
      </Plain>
      <Section title="Top 25">
        <Scroll>
          <table className="tbl">
            <thead>
              <tr>
                <th>#</th>
                <th>Game</th>
                <th>When</th>
                <th className="r">Margin</th>
                <th className="r">Combined</th>
                <th className="r">Close</th>
                <th className="r">Shootout</th>
                <th className="r">Stakes</th>
                <th className="r">Upset</th>
                <th className="r">Rivalry</th>
                <th className="r">Drama</th>
              </tr>
            </thead>
            <tbody>
              {games.map((g, i) => (
                <tr key={g.id}>
                  <td className="num text-fog">{i + 1}</td>
                  <td>
                    <Link href={`/greatest-games/${g.id}`} className="hover:text-bulb">
                      <span className="font-semibold">{g.winner.teamName}</span> <span className="num">{f2(g.winner.points)}</span>
                      <span className="text-fog"> over </span>
                      {g.loser.teamName} <span className="num">{f2(g.loser.points)}</span>
                    </Link>
                    <p className="text-sm text-fog">
                      <Chip id={g.winner.ownerId} link={false} /> <span>vs</span> <Chip id={g.loser.ownerId} link={false} />
                    </p>
                  </td>
                  <td className="num text-fog">
                    {g.season}, week {g.week}
                    {g.label ? ` (${g.label})` : ""}
                  </td>
                  <td className="r num">{f2(g.margin)}</td>
                  <td className="r num">{f1(g.combined)}</td>
                  <td className="r num text-fog">{f1(g.parts.close)}</td>
                  <td className="r num text-fog">{f1(g.parts.points)}</td>
                  <td className="r num text-fog">{f1(g.parts.stakes)}</td>
                  <td className="r num text-fog">{f1(g.parts.upset)}</td>
                  <td className="r num text-fog">{f1(g.parts.rivalry)}</td>
                  <td className="r num font-semibold text-bulb">{f1(g.score)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Scroll>
      </Section>
    </>
  );
}
