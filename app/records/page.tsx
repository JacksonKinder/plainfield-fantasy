import { gameRecords, seasonRecords, streaks, type GameLine } from "@/lib/stats";
import { f1, f2, rec, signed } from "@/lib/format";
import { Chip, Plain, PageTitle, Scroll, Section } from "@/components/ui";

function GameTable({ rows, margin }: { rows: GameLine[]; margin?: boolean }) {
  return (
    <Scroll>
      <table className="tbl">
        <thead>
          <tr>
            <th>#</th>
            <th>Manager</th>
            <th className="r">Score</th>
            <th>Against</th>
            <th className="r">{margin ? "Margin" : "Their score"}</th>
            <th>When</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((l, i) => (
            <tr key={i}>
              <td className="num text-fog">{i + 1}</td>
              <td>
                <Chip id={l.ownerId} />
              </td>
              <td className="r num font-semibold">{f2(l.points)}</td>
              <td>
                <Chip id={l.opponentId} />
              </td>
              <td className="r num">{margin ? f2(Math.abs(l.points - l.oppPoints)) : f2(l.oppPoints)}</td>
              <td className="num text-fog">
                {l.season}, week {l.week}
                {l.label && l.label !== "Wild card" ? ` (${l.label})` : ""}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Scroll>
  );
}

function SeasonTable({ rows, show }: { rows: ReturnType<typeof seasonRecords>["mostPoints"]; show: (t: (typeof rows)[number]) => string }) {
  return (
    <Scroll>
      <table className="tbl">
        <tbody>
          {rows.map((t, i) => (
            <tr key={`${t.season}-${t.rosterId}`}>
              <td className="num text-fog">{i + 1}</td>
              <td>
                <Chip id={t.ownerId} />
              </td>
              <td className="num text-fog">
                {t.season} · {t.teamName}
              </td>
              <td className="r num font-semibold">{show(t)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Scroll>
  );
}

export const metadata = { title: "Record book" };

export default function Records() {
  const g = gameRecords();
  const sr = seasonRecords();
  const st = streaks();
  return (
    <>
      <PageTitle title="Record book" sub="The best, the worst and the closest in league history." />
      <Plain>
        <p>
          Every list here uses finished games only, from the regular season and the real playoff games. A &quot;score&quot; is one team&apos;s
          fantasy points in one week. Records update by themselves as new weeks finish.
        </p>
      </Plain>

      <Section title="Highest single-week scores">
        <GameTable rows={g.highest} />
      </Section>
      <Section title="Lowest single-week scores">
        <GameTable rows={g.lowest} />
      </Section>
      <Section title="Biggest blowouts">
        <GameTable rows={g.blowouts} margin />
        <Plain>
          <p>Margin is the winner&apos;s score minus the loser&apos;s score. A bigger number is a worse beating.</p>
        </Plain>
      </Section>
      <Section title="Closest finishes">
        <GameTable rows={g.closest} margin />
      </Section>
      <Section title="Scored big and still lost">
        <GameTable rows={g.highLoss} />
        <Plain>
          <p>These managers had a great week and lost anyway because their opponent had a better one. Bad luck, not bad managing.</p>
        </Plain>
      </Section>
      <Section title="Won with a tiny score">
        <GameTable rows={g.lowWin} />
      </Section>

      <Section title="Longest winning streaks">
        <StreakTable rows={st.win} />
      </Section>
      <Section title="Longest losing streaks">
        <StreakTable rows={st.loss} />
        <Plain>
          <p>A streak is consecutive games won (or lost) in a row. Streaks carry across seasons, so a run can start in December and end the next September.</p>
        </Plain>
      </Section>

      <Section title="Best and worst seasons">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
          <div>
            <h3 className="mb-2 font-semibold text-bulb">Most points in a season</h3>
            <SeasonTable rows={sr.mostPoints} show={(t) => f1(t.pf)} />
          </div>
          <div>
            <h3 className="mb-2 font-semibold text-bulb">Fewest points in a season</h3>
            <SeasonTable rows={sr.fewestPoints} show={(t) => f1(t.pf)} />
          </div>
          <div>
            <h3 className="mb-2 font-semibold text-bulb">Best regular-season record</h3>
            <SeasonTable rows={sr.bestRecord} show={(t) => rec(t.wins, t.losses, t.ties)} />
          </div>
          <div>
            <h3 className="mb-2 font-semibold text-bulb">Worst regular-season record</h3>
            <SeasonTable rows={sr.worstRecord} show={(t) => rec(t.wins, t.losses, t.ties)} />
          </div>
          <div>
            <h3 className="mb-2 font-semibold text-bulb">Luckiest seasons</h3>
            <SeasonTable rows={sr.luckiest} show={(t) => signed(t.luck)} />
          </div>
          <div>
            <h3 className="mb-2 font-semibold text-bulb">Unluckiest seasons</h3>
            <SeasonTable rows={sr.unluckiest} show={(t) => signed(t.luck)} />
          </div>
          <div>
            <h3 className="mb-2 font-semibold text-bulb">Most consistent</h3>
            <SeasonTable rows={sr.mostConsistent} show={(t) => `±${f1(t.weeklyStdev)}`} />
          </div>
          <div>
            <h3 className="mb-2 font-semibold text-bulb">Boom or bust</h3>
            <SeasonTable rows={sr.boomBust} show={(t) => `±${f1(t.weeklyStdev)}`} />
          </div>
        </div>
        <Plain>
          <p>
            Luck is wins you got minus wins your scores deserved, so a big plus means a soft schedule. Consistency is how far a team&apos;s weekly
            scores swing around its own average. A small number means steady. A big number means some huge weeks and some duds.
          </p>
        </Plain>
      </Section>
    </>
  );
}

function StreakTable({ rows }: { rows: ReturnType<typeof streaks>["win"] }) {
  return (
    <Scroll>
      <table className="tbl">
        <tbody>
          {rows.map((s, i) => (
            <tr key={i}>
              <td className="num text-fog">{i + 1}</td>
              <td>
                <Chip id={s.ownerId} />
              </td>
              <td className="r num font-semibold">{s.length} games</td>
              <td className="num text-fog">
                {s.from.season} week {s.from.week} to {s.to.season} week {s.to.week}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Scroll>
  );
}
