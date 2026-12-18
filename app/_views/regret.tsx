import { getModel, manager } from "@/lib/league";
import { labYear, regretYear, replayStart } from "@/lib/labs";
import { f1 } from "@/lib/format";
import { LabReplay } from "@/components/LabLineup";
import { Chip, NameLink, PageTitle, Plain, Scroll, Section, Takeaway, YearTabs } from "@/components/ui";

export const dynamicParams = false;
export function generateStaticParams() {
  return getModel().seasons.map((s) => ({ year: String(s.year) }));
}

export async function generateMetadata({ params }: { params: Promise<{ year: string }> }) {
  const { year } = await params;
  return { title: `${year} regret machine` };
}

export default async function Regret({ params }: { params: Promise<{ year: string }> }) {
  const year = Number((await params).year);
  const { rows, board } = regretYear(year);
  const lab = { ...labYear(year), initial: replayStart(year) };
  return (
    <>
      <PageTitle title={`${year} regret machine`} sub="Losses a better lineup would have won." />
      <YearTabs base="/lineup-center/regret" years={getModel().seasons.map((s) => s.year)} active={year} />
      <Plain>
        <p>
          For each loss we check whether a different lineup, using only players already on that roster and respecting the starting slots, would have
          won. If so, the loss is listed with the fewest swaps that flip it. Consolation games are skipped.
        </p>
      </Plain>
      <Section title="Season leaderboard">
        <Scroll>
          <table className="tbl">
            <thead>
              <tr>
                <th>Manager</th>
                <th className="r">Losses that were wins</th>
                <th className="r">Median losses that were wins</th>
                <th className="r">Points left on bench</th>
              </tr>
            </thead>
            <tbody>
              {board.map((b) => (
                <tr key={b.ownerId}>
                  <td>
                    <p className="font-semibold">{b.teamName}</p>
                    <p className="text-sm text-fog"><Chip id={b.ownerId} /></p>
                  </td>
                  <td className="r num font-semibold">{b.headToHead}</td>
                  <td className="r num">{b.median}</td>
                  <td className="r num">{f1(b.left)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Scroll>
        <p className="mt-2 text-sm text-fog">Points left on the bench count regular-season weeks only, the same as the lineup efficiency page. Loss counts include playoff games.</p>
      </Section>
      <Section title="Bench regret replay">
        <LabReplay data={lab} />
      </Section>
      <Section title={`All ${rows.length} regret losses`}>
        <Scroll>
          <table className="tbl">
            <thead>
              <tr>
                <th>Week</th>
                <th>Manager</th>
                <th>Game</th>
                <th className="r">Score</th>
                <th>Swaps that win it</th>
                <th className="r">Would have won by</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i}>
                  <td className="num">{r.week}</td>
                  <td><NameLink id={r.ownerId} /></td>
                  <td className="text-sm">{r.opp ? manager(r.opp).name : "Median"}<span className="block text-fog">{r.kind}</span></td>
                  <td className="r num">{f1(r.actual)} to {f1(r.oppPts)}</td>
                  <td className="text-sm">
                    {r.wholeLineup && <span className="text-fog">Needs the full best lineup. </span>}
                    {r.swaps.map((s, k) => (
                      <span key={k} className="block">
                        Bench {s.outName} ({s.outPos}, {f1(s.outPts)}) for {s.inName} ({s.inPos}, {f1(s.inPts)})
                      </span>
                    ))}
                  </td>
                  <td className="r num font-semibold text-win">+{f1(r.wonBy)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Scroll>
      </Section>
      {board.length > 0 && (() => {
        const most = [...board].sort((a, b) => b.headToHead - a.headToHead)[0];
        const leftMost = [...board].sort((a, b) => b.left - a.left)[0];
        const total = board.reduce((n, b) => n + b.headToHead, 0);
        const close = rows.filter((r) => r.wonBy < 5).length;
        return (
          <Takeaway
            points={[
              `${total} losses this season could have been wins with a different lineup. ${manager(most.ownerId).name} had the most (${most.headToHead}).`,
              most.ownerId !== leftMost.ownerId && `${manager(leftMost.ownerId).name} left the most points on the bench (${f1(leftMost.left)}).`,
              rows.length > 0 && `${close} of the ${rows.length} regret losses would have been won by under 5 points, so a single better start can decide a game.`,
            ]}
          />
        );
      })()}
    </>
  );
}
