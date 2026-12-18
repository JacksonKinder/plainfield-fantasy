import { goat } from "@/lib/lists";
import { pct, rec, signed } from "@/lib/format";
import { Chip, Plain, PageTitle, Scroll, Takeaway } from "@/components/ui";
import { manager } from "@/lib/league";

export const metadata = { title: "The GOAT ranking" };

export default function Goat() {
  const rows = goat();
  return (
    <>
      <PageTitle title="The GOAT ranking" sub="Every manager ranked all time, on a points system." />
      <Plain>
        <p>
          <strong>25 points per title</strong>, <strong>10 per runner-up</strong>, <strong>4 per playoff trip</strong>, plus a bonus for win rate above 50%
          and for an Elo rating above 1500. Titles count most because that is the goal. The breakdown shows where each score comes from, and
          managers need 2+ seasons.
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
      {rows.length > 1 && (() => {
        const [a, b] = rows;
        const noTitle = rows.find((r) => r.c.titles === 0);
        return (
          <Takeaway
            points={[
              `${manager(a.c.id).name} is the greatest manager on this scale, with ${a.total.toFixed(1)} points and ${a.c.titles} ${a.c.titles === 1 ? "title" : "titles"}.`,
              `${manager(b.c.id).name} is second at ${b.total.toFixed(1)}, ${(a.total - b.total).toFixed(1)} points back.`,
              noTitle && noTitle !== a && `${manager(rows.reduce((best, r) => (r.c.titles === 0 && r.total > best.total ? r : best), noTitle).c.id).name} is the highest-ranked manager without a title.`,
              "Change the weights and the order would change, so treat it as a conversation starter.",
            ]}
          />
        );
      })()}
    </>
  );
}
