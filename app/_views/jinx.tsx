import { jinx, BUZZSAW_OVER, BUZZSAW_TOP, SHUFFLES, type Buzz } from "@/lib/gamelab";
import { manager } from "@/lib/league";
import { Chip, NameLink, PageTitle, Plain, Scroll, Section, Takeaway } from "@/components/ui";
import { f1, pct, signed } from "@/lib/format";

export const metadata = { title: "Jinx index" };

function GameRow({ b }: { b: Buzz }) {
  return (
    <tr>
      <td className="num">
        {b.season} wk {b.week}
      </td>
      <td>
        <NameLink id={b.ownerId} />
      </td>
      <td className="r num">{f1(b.pts)}</td>
      <td className="r num">{b.rank}</td>
      <td>
        <NameLink id={b.oppId} />
      </td>
      <td className="r num">{f1(b.oppPts)}</td>
      <td className="r num">{f1(b.oppAvg)}</td>
      <td className="r num font-semibold">{signed(b.oppPts - b.oppAvg)}</td>
    </tr>
  );
}

export default function Jinx() {
  const j = jinx();
  const worst = j.rows[0];
  const best = j.rows[j.rows.length - 1];
  const counts = new Map<string, number>();
  for (const b of j.buzzsaws) counts.set(b.ownerId, (counts.get(b.ownerId) ?? 0) + 1);
  const buzzBoard = [...counts].sort((a, b) => b[1] - a[1]);
  const head = (
    <thead>
      <tr>
        <th>Week</th>
        <th>Team</th>
        <th className="r">Score</th>
        <th className="r">Rank that week</th>
        <th>Opponent</th>
        <th className="r">Opp. score</th>
        <th className="r">Opp. average</th>
        <th className="r">Opp. vs average</th>
      </tr>
    </thead>
  );
  return (
    <>
      <PageTitle title="Jinx index" sub="Do opponents play their best against you?" />
      <Plain>
        <p>
          <strong>Jinx index</strong> is how far above their own season average your opponents scored against you. Plus means opponents play up
          against you. We also reshuffled opponents {SHUFFLES.toLocaleString()} times to see how often luck alone gives a number this far from zero.
        </p>
        <p>
          A <strong>buzzsaw loss</strong> is a loss with a top-{BUZZSAW_TOP} score while your opponent beat their own average by {BUZZSAW_OVER}+. A{" "}
          <strong>lucky dodge</strong> is the reverse. Median games are not counted.
        </p>
      </Plain>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <div className="rounded-md border border-loss/40 bg-pitch/60 p-4">
          <p className="text-sm text-fog">Most jinxed</p>
          <p className="mt-1">
            <Chip id={worst.ownerId} />
          </p>
          <p className="mt-2 text-fog">
            Opponents scored <span className="num font-semibold text-chalk">{signed(worst.index)}</span> over their own average across{" "}
            {worst.games} games. Random schedules did that {pct(worst.chance)} of the time.
          </p>
        </div>
        <div className="rounded-md border border-win/40 bg-pitch/60 p-4">
          <p className="text-sm text-fog">Least jinxed</p>
          <p className="mt-1">
            <Chip id={best.ownerId} />
          </p>
          <p className="mt-2 text-fog">
            Opponents scored <span className="num font-semibold text-chalk">{signed(best.index)}</span> against their own average across{" "}
            {best.games} games. Random schedules did that {pct(best.chance)} of the time.
          </p>
        </div>
      </div>

      <Section title="Jinx index, all time">
        <Scroll>
          <table className="tbl">
            <thead>
              <tr>
                <th>Manager</th>
                <th className="r">Games</th>
                <th className="r">Jinx index</th>
                <th className="r">Chance a random schedule does this</th>
                {j.years.map((y) => (
                  <th key={y} className="r">
                    {y}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {j.rows.map((r) => (
                <tr key={r.ownerId}>
                  <td>
                    <Chip id={r.ownerId} />
                  </td>
                  <td className="r num">{r.games}</td>
                  <td className={`r num font-semibold ${r.index > 0 ? "text-loss" : r.index < 0 ? "text-win" : ""}`}>{signed(r.index)}</td>
                  <td className="r num">{pct(r.chance)}</td>
                  {j.years.map((y) => (
                    <td key={y} className="r num text-fog">
                      {r.byYear[y] ? signed(r.byYear[y].index) : ""}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </Scroll>
        <p className="mt-2 text-sm text-fog">Red means opponents played above their average against this manager, green means below.</p>
      </Section>

      <Section title={`Buzzsaw losses (${j.buzzsaws.length})`}>
        {buzzBoard.length > 0 && (
          <p className="mb-3 text-fog">
            Most buzzsaws: <span style={{ color: manager(buzzBoard[0][0]).color }}>{manager(buzzBoard[0][0]).name}</span> with {buzzBoard[0][1]}.
          </p>
        )}
        <Scroll>
          <table className="tbl">
            {head}
            <tbody>
              {j.buzzsaws.map((b) => (
                <GameRow key={`${b.season}-${b.week}-${b.ownerId}`} b={b} />
              ))}
            </tbody>
          </table>
        </Scroll>
      </Section>

      <Section title={`Lucky dodges (${j.dodges.length})`}>
        <Scroll>
          <table className="tbl">
            {head}
            <tbody>
              {j.dodges.map((b) => (
                <GameRow key={`${b.season}-${b.week}-${b.ownerId}`} b={b} />
              ))}
            </tbody>
          </table>
        </Scroll>
      </Section>
      <Takeaway
        points={[
          `${manager(worst.ownerId).name} has the worst jinx: opponents score ${f1(worst.index)} points over their own average against them. ${manager(best.ownerId).name} has the best luck, at ${signed(best.index)}.`,
          worst.chance > 0.05
            ? "Random schedules produce gaps like that often, so this is bad luck, not a real jinx."
            : `Random schedules rarely produce a gap that big (${pct(worst.chance)} of the time), so this one may be more than luck.`,
          buzzBoard[0] && `${manager(buzzBoard[0][0]).name} has taken the most buzzsaw losses (${buzzBoard[0][1]}): a great score, beaten by an opponent's career night.`,
        ]}
      />
    </>
  );
}
