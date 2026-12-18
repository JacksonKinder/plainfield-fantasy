import { skillVsLuck, SIMS, type SimSeason } from "@/lib/insights";
import { f1, pct, signed } from "@/lib/format";
import { manager } from "@/lib/league";
import { Chip, Plain, PageTitle, Scroll, Section, Takeaway } from "@/components/ui";
import { InsightTabs } from "@/components/InsightTabs";

export const metadata = { title: "Skill vs luck" };

const tone = (n: number) => (n > 0.5 ? "text-win" : n < -0.5 ? "text-loss" : "");

function SeasonView({ s }: { s: SimSeason }) {
  const rows = [...s.teams].sort((a, b) => b.gifted - a.gifted);
  const lucky = s.teams.filter((t) => t.madePlayoffs && t.playoffChance < 0.5);
  const unlucky = s.teams.filter((t) => !t.madePlayoffs && t.playoffChance >= 0.5);
  return (
    <div>
      <Scroll>
        <table className="tbl">
          <thead>
            <tr>
              <th>Team</th>
              <th className="r">Actual wins</th>
              <th className="r">Earned wins</th>
              <th className="r">Gifted</th>
              <th className="r">Made playoffs</th>
              <th className="r">Playoff chance</th>
              <th>Verdict</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((t) => (
              <tr key={t.ownerId}>
                <td>
                  <p className="font-semibold">{t.teamName}</p>
                  <p className="text-sm text-fog">
                    <Chip id={t.ownerId} />
                  </p>
                </td>
                <td className="r num">{f1(t.actualWins)}</td>
                <td className="r num">{f1(t.earnedWins)}</td>
                <td className={`r num font-semibold ${tone(t.gifted)}`}>{signed(t.gifted)}</td>
                <td className="r num">{t.madePlayoffs ? "Yes" : "No"}</td>
                <td className="r num">{pct(t.playoffChance)}</td>
                <td className="text-sm">
                  {t.madePlayoffs && t.playoffChance < 0.5 ? <span className="text-win">Lucky to get in</span> : null}
                  {!t.madePlayoffs && t.playoffChance >= 0.5 ? <span className="text-loss">Unlucky to miss</span> : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Scroll>
      <p className="mt-3 max-w-[68ch] text-sm text-fog">
        {lucky.length || unlucky.length
          ? `${lucky.length} ${lucky.length === 1 ? "team" : "teams"} made the playoffs with under a 50% chance on a random schedule, and ${unlucky.length} missed with a 50% chance or better.`
          : "Nobody in this season made the playoffs against the odds or missed them against the odds."}{" "}
        {s.weeks} regular season weeks, {s.playoffTeams} playoff spots{s.hasMedian ? ", median game wins included in every number" : ""}.
      </p>
    </div>
  );
}

export default function SkillVsLuck() {
  const { seasons, allTime } = skillVsLuck();
  const lucky = seasons.reduce((n, s) => n + s.teams.filter((t) => t.madePlayoffs && t.playoffChance < 0.5).length, 0);
  const unlucky = seasons.reduce((n, s) => n + s.teams.filter((t) => !t.madePlayoffs && t.playoffChance >= 0.5).length, 0);
  const tabs = [
    {
      id: "all",
      label: "All time",
      content: (
        <Scroll>
          <table className="tbl">
            <thead>
              <tr>
                <th>Manager</th>
                <th className="r">Seasons</th>
                <th className="r">Actual wins</th>
                <th className="r">Earned wins</th>
                <th className="r">Gifted</th>
                <th className="r">Gifted per season</th>
                <th className="r">Playoffs</th>
                <th className="r">Playoffs expected</th>
              </tr>
            </thead>
            <tbody>
              {allTime.map((r) => (
                <tr key={r.ownerId}>
                  <td>
                    <Chip id={r.ownerId} />
                  </td>
                  <td className="r num">{r.seasons}</td>
                  <td className="r num">{f1(r.actual)}</td>
                  <td className="r num">{f1(r.earned)}</td>
                  <td className={`r num font-semibold ${tone(r.gifted)}`}>{signed(r.gifted)}</td>
                  <td className={`r num ${tone(r.gifted / r.seasons)}`}>{signed(r.gifted / r.seasons)}</td>
                  <td className="r num">{r.playoffsActual}</td>
                  <td className="r num">{f1(r.playoffsExpected)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Scroll>
      ),
    },
    ...[...seasons].reverse().map((s) => ({ id: String(s.year), label: String(s.year), content: <SeasonView s={s} /> })),
  ];
  return (
    <>
      <PageTitle title="Skill vs luck" sub="Wins earned by scoring, against wins handed out by the schedule." />
      <Plain>
        <p>
          We kept every team&apos;s real weekly scores and shuffled who played whom, {SIMS.toLocaleString()} times per season. <strong>Earned
          wins</strong> is the average record across those replays, and playoff chance is how often the team finished in a playoff spot.{" "}
          <strong>Gifted</strong> is actual wins minus earned wins: positive means the real schedule was kind, negative means it was cruel.
        </p>
      </Plain>
      <Section title="Earned wins and gifted wins">
        <InsightTabs tabs={tabs} />
      </Section>
      {allTime.length > 0 && (
        <Takeaway
          points={[
            allTime[0].gifted > 0.5 &&
              `${manager(allTime[0].ownerId).name} has been the luckiest manager: about ${f1(allTime[0].gifted)} more wins than their scores earned over ${allTime[0].seasons} seasons.`,
            allTime.at(-1)!.gifted < -0.5 &&
              `${manager(allTime.at(-1)!.ownerId).name} has been the unluckiest: about ${f1(-allTime.at(-1)!.gifted)} fewer wins than their scores earned over ${allTime.at(-1)!.seasons} seasons.`,
            `Across ${seasons.length} seasons, ${lucky} ${lucky === 1 ? "team" : "teams"} made the playoffs with under a 50% chance on a random schedule, and ${unlucky} missed with 50% or better.`,
            "The schedule can hand out or take away a few wins, so judge a manager by earned wins, not the record alone.",
          ]}
        />
      )}
    </>
  );
}
