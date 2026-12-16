import { defenseVsPosition } from "@/lib/series";
import { Plain, PageTitle, Scroll } from "@/components/ui";

export const metadata = { title: "Defense vs position" };

export default function Dvp() {
  const d = defenseVsPosition();
  if (!d) return <PageTitle title="Defense vs position" sub="NFL data has not been loaded yet. Run npm run fetch-nfl." />;
  const pos = ["QB", "RB", "WR", "TE"];
  const shade = (rank: number) => `rgb(${rank <= 8 ? "84 197 133" : rank >= 25 ? "232 100 79" : "236 232 218"} / ${rank <= 8 ? (9 - rank) * 0.05 : rank >= 25 ? (rank - 24) * 0.05 : 0.03})`;
  const sorted = [...d.table].sort((a, b) => a.team.localeCompare(b.team));
  return (
    <>
      <PageTitle title="Defense vs position" sub={`Fantasy points each NFL defense allows, through week ${d.throughWeek}.`} />
      <Plain>
        <p>
          Some defenses are soft against certain positions. For each NFL team we add up the fantasy points every quarterback, running back, wide
          receiver, and tight end scored against it, then divide by the games it played. <strong>Green</strong> means the defense gives up a lot, so
          the players facing it have a good matchup. <strong>Red</strong> means it shuts that position down. The small number is the rank out of 32,
          where 1 is the easiest matchup.
        </p>
      </Plain>
      <Scroll>
        <table className="tbl">
          <thead>
            <tr>
              <th>Defense</th>
              <th className="r">Games</th>
              {pos.map((p) => (
                <th key={p} className="r">
                  {p}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sorted.map((t) => (
              <tr key={t.team}>
                <td className="font-semibold">{t.team}</td>
                <td className="r num text-fog">{t.games}</td>
                {pos.map((p) => (
                  <td key={p} className="r num" style={{ background: shade(d.ranks[t.team][p]) }}>
                    {t.cells[p].toFixed(1)} <span className="text-xs text-fog">#{d.ranks[t.team][p]}</span>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </Scroll>
    </>
  );
}
