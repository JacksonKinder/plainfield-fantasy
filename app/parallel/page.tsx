import { manager } from "@/lib/league";
import { parallelCheck, parallelData, scoringTable } from "@/lib/labs";
import { LabParallel } from "@/components/LabParallel";
import { PageTitle, Plain, Scroll, Section } from "@/components/ui";

export const metadata = { title: "Parallel league" };

export default function Parallel() {
  const d = parallelData();
  const check = parallelCheck();
  const sc = scoringTable();
  return (
    <>
      <PageTitle title="Parallel league" sub="Change the rules, replay every season, and crown new champions." />
      <Plain>
        <p>
          This replays each finished season with real weekly scores but your rules. Turn the weekly median game on or off, change how many teams
          make the playoffs, or seed by points instead of record. Standings are rebuilt from the real weekly scores and the real schedule, then
          the playoff bracket is played again. A higher seed advances on a tie. Four-team brackets play in the last two playoff weeks.
        </p>
      </Plain>
      <Section title="Check against real history">
        <Scroll>
          <table className="tbl">
            <thead>
              <tr>
                <th>Season</th>
                <th>Real champion</th>
                <th>Replayed champion</th>
                <th className="r">Champion</th>
                <th className="r">Standings</th>
                <th className="r">Playoff games</th>
              </tr>
            </thead>
            <tbody>
              {check.map((c) => (
                <tr key={c.year}>
                  <td className="num">{c.year}</td>
                  <td>{c.real}</td>
                  <td>{c.replayed}</td>
                  <td className="r">{c.championOk ? "✓ match" : "No match"}</td>
                  <td className="r">{c.standingsOk ? "✓ match" : "No match"}</td>
                  <td className="r num">{c.gamesMatched === c.gamesTotal ? "✓ " : ""}{c.gamesMatched} of {c.gamesTotal}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Scroll>
        <p className="mt-2 text-sm text-fog">Real settings: median game as it was, 6 teams, seeded by record. The replay should match the record books before you change anything.</p>
      </Section>
      <Section title="Build your league">
        <LabParallel seasons={d.seasons} names={d.names} />
        <p className="mt-3 text-sm text-fog">Only finished seasons are replayed. The current season has no playoff scores yet.</p>
      </Section>
      {sc && (
        <Section title={`${sc.year} standings under other scoring`}>
          <p className="mb-3 max-w-[68ch] text-fog">Through week {sc.throughWeek}. Each team is re-scored from player stats. Rank is the regular-season finish and the top {sc.playoffTeams} make the playoffs.</p>
          <Scroll>
            <table className="tbl">
              <thead>
                <tr>
                  <th>Manager</th>
                  <th className="r">Real rank</th>
                  {sc.scenarios.map((s) => (
                    <th key={s.id} className="r">{s.label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sc.rows.map((r) => (
                  <tr key={r.ownerId}>
                    <td className="font-semibold">{manager(r.ownerId).name}</td>
                    <td className="r num">{r.rank} <span className="text-fog">({r.w}-{r.l})</span></td>
                    {sc.scenarios.map((s) => {
                      const x = r.by[s.id];
                      return (
                        <td key={s.id} className={`r num ${x.rank <= sc.playoffTeams && r.rank > sc.playoffTeams ? "text-win" : x.rank > sc.playoffTeams && r.rank <= sc.playoffTeams ? "text-loss" : ""}`}>
                          {x.rank} <span className="text-fog">({x.w}-{x.l})</span>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </Scroll>
        </Section>
      )}
    </>
  );
}
