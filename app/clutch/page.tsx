import { clutch, CLOSE_MARGIN, type ClutchBucket } from "@/lib/insights";
import { f1, rec, signed } from "@/lib/format";
import { Chip, Plain, PageTitle, Scroll, Section } from "@/components/ui";

export const metadata = { title: "Clutch index" };

const tone = (n: number) => (n > 0.5 ? "text-win" : n < -0.5 ? "text-loss" : "text-fog");

function Cells({ b }: { b: ClutchBucket }) {
  if (!b.games) return <td colSpan={3} className="r num text-fog">none</td>;
  return (
    <>
      <td className="r num">{rec(b.wins, b.losses, b.ties)}</td>
      <td className="r num text-fog">{f1(b.expected)}</td>
      <td className={`r num font-semibold ${tone(b.index)}`}>{signed(b.index)}</td>
    </>
  );
}

export default function Clutch() {
  const rows = clutch();
  const best = rows[0];
  const worst = rows[rows.length - 1];
  const head = (title: string) => (
    <th colSpan={3} className="!text-center border-l border-chalk/10">
      {title}
    </th>
  );
  return (
    <>
      <PageTitle title="Clutch index" sub="Who actually wins the games that are on the line, and who just gets the points?" />
      <Plain>
        <p>
          Every manager gets an <strong>expected win rate</strong> for each game: the share of the league their score would have beaten that
          week. A 120 in a week where most teams scored under 100 is a near sure win, even if the matchup is close. Add those up and you have the
          wins a manager should have won. <strong>Clutch index</strong> is actual wins minus expected wins. Positive means they won more of these
          games than their scoring says they should have.
        </p>
        <p>
          Close games are decided by under {CLOSE_MARGIN} points. Playoff games are title bracket games only: wild card, semifinals, and the
          championship. Every one of them is an elimination game, since the loser can no longer win the title. The median game, consolation games,
          and the third and fifth place games are never counted.
        </p>
      </Plain>

      <Section title="All-time clutch ranking">
        <Scroll>
          <table className="tbl">
            <thead>
              <tr>
                <th rowSpan={2}>#</th>
                <th rowSpan={2}>Manager</th>
                {head("Close games")}
                {head("Playoff games")}
                {head("Elimination games")}
                {head("All of these")}
              </tr>
              <tr>
                {[0, 1, 2, 3].flatMap((i) =>
                  ["Record", "Expected", "Index"].map((h) => (
                    <th key={`${i}${h}`} className="r">
                      {h}
                    </th>
                  )),
                )}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r.ownerId}>
                  <td className="num text-fog">{i + 1}</td>
                  <td>
                    <Chip id={r.ownerId} />
                  </td>
                  <Cells b={r.close} />
                  <Cells b={r.playoff} />
                  <Cells b={r.elimination} />
                  <Cells b={r.overall} />
                </tr>
              ))}
            </tbody>
          </table>
        </Scroll>
        <Plain title="How to read it">
          <p>
            The ranking sorts by the last group, which counts every close or playoff game once (a close playoff game is not double counted there).
            {best && worst && best.ownerId !== worst.ownerId && (
              <>
                {" "}
                The best index is <Chip id={best.ownerId} /> at {signed(best.overall.index)} over {best.overall.games} games. The worst is{" "}
                <Chip id={worst.ownerId} /> at {signed(worst.overall.index)} over {worst.overall.games}.
              </>
            )}
          </p>
          <p>
            Be careful with small samples. A manager with a handful of close games can swing a full win either way on one coin flip. Treat anything
            inside plus or minus 1 as noise, and give the numbers more weight as the game counts grow.
          </p>
        </Plain>
      </Section>
    </>
  );
}
