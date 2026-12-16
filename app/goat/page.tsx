import { goat } from "@/lib/lists";
import { pct, rec, signed } from "@/lib/format";
import { Chip, Plain, PageTitle, Scroll } from "@/components/ui";

export const metadata = { title: "The GOAT ranking" };

export default function Goat() {
  const rows = goat();
  return (
    <>
      <PageTitle title="The GOAT ranking" sub="Who is the greatest manager in league history?" />
      <Plain>
        <p>
          We settled the debate with a points system. A manager earns <strong>25 points per title</strong>, <strong>10 per runner-up finish</strong>,{" "}
          <strong>4 per playoff trip</strong>, a bonus for how far their win rate is above 50%, and a bonus for their Elo rating above the starting
          1500. Titles count the most because that is what everyone is playing for. You can argue with the weights. The breakdown is shown so
          you can see exactly where each score comes from. Only managers with two or more seasons are included.
        </p>
      </Plain>
      <Scroll>
        <table className="tbl">
          <thead>
            <tr>
              <th>#</th>
              <th>Manager</th>
              <th className="r">Score</th>
              <th className="r">Titles</th>
              <th className="r">Finals</th>
              <th className="r">Playoffs</th>
              <th className="r">Win rate</th>
              <th className="r">Elo</th>
              <th className="r">Record</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.c.id}>
                <td className="num text-fog">{i + 1}</td>
                <td>
                  <Chip id={r.c.id} />
                </td>
                <td className="r num text-lg font-bold text-bulb">{r.total.toFixed(1)}</td>
                <td className="r num">{signed(r.parts.titles, 0)}</td>
                <td className="r num">{signed(r.parts.finals, 0)}</td>
                <td className="r num">{signed(r.parts.playoffs, 0)}</td>
                <td className="r num">
                  {signed(r.parts.winRate)} <span className="text-fog">({pct(r.c.winPct)})</span>
                </td>
                <td className="r num">{signed(r.parts.elo)}</td>
                <td className="r num text-fog">{rec(r.c.wins, r.c.losses, r.c.ties)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Scroll>
    </>
  );
}
