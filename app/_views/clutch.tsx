import { clutch, CLOSE_MARGIN, type ClutchBucket } from "@/lib/insights";
import { f1, rec, signed } from "@/lib/format";
import { Chip, Plain, PageTitle, Scroll, Section, Takeaway } from "@/components/ui";
import { manager } from "@/lib/league";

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
      <PageTitle title="Clutch index" sub="Who wins the games on the line, beyond how many points they score." />
      <Plain>
        <p>
          Each game, a manager&apos;s <strong>expected win rate</strong> is the share of the league their score would have beaten that week. Adding
          those up gives the wins they should have. <strong>Clutch index</strong> is actual wins minus expected wins, so plus means they win more
          than their scoring says.
        </p>
        <p>
          Close games are decided by under {CLOSE_MARGIN} points. Playoff games are title-bracket games only. Median, consolation and placement
          games never count.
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
            Ranked by the last group, which counts each close or playoff game once.
            {best && worst && best.ownerId !== worst.ownerId && (
              <>
                {" "}
                Best: <Chip id={best.ownerId} /> at {signed(best.overall.index)} over {best.overall.games} games. Worst: <Chip id={worst.ownerId} /> at{" "}
                {signed(worst.overall.index)} over {worst.overall.games}.
              </>
            )}
          </p>
          <p>Small samples are noisy: treat anything within plus or minus 1 as luck.</p>
        </Plain>
      </Section>
      {best && worst && best.ownerId !== worst.ownerId && (
        <Takeaway
          points={[
            `${manager(best.ownerId).name} is the most clutch: ${signed(best.overall.index)} wins above what their scoring predicts over ${best.overall.games} close or playoff games.`,
            `${manager(worst.ownerId).name} is the least clutch at ${signed(worst.overall.index)} over ${worst.overall.games}.`,
            Math.abs(best.overall.index) < 1 && "Even the best number is small, so clutch looks more like luck than a lasting skill in this league.",
          ]}
        />
      )}
    </>
  );
}
