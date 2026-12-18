import { getModel, manager, season } from "@/lib/league";
import { scheduleSwap } from "@/lib/analytics";
import { f1, signed } from "@/lib/format";
import { Chip, Plain, PageTitle, Scroll, Section, Takeaway, YearTabs } from "@/components/ui";

export const dynamicParams = false;
export function generateStaticParams() {
  return getModel().seasons.map((s) => ({ year: String(s.year) }));
}

export async function generateMetadata({ params }: { params: Promise<{ year: string }> }) {
  const { year } = await params;
  return { title: `${year} luck and schedule` };
}

export default async function Luck({ params }: { params: Promise<{ year: string }> }) {
  const year = Number((await params).year);
  const s = season(year);
  const { ids, grid } = scheduleSwap(year);
  const byLuck = [...s.teams].sort((a, b) => b.luck - a.luck);
  const paRank = [...s.teams].sort((a, b) => b.pa - a.pa);
  const shade = (w: number, l: number) => {
    const g = w + l;
    if (!g) return "transparent";
    const share = w / g;
    return share >= 0.5 ? `rgb(61 240 176 / ${(share - 0.5) * 0.9})` : `rgb(255 122 147 / ${(0.5 - share) * 0.9})`;
  };
  return (
    <>
      <PageTitle title={`${year} luck and schedule`} sub="How much of your record was skill, and how much was who you played?" />
      <YearTabs base="/luck-and-skill/luck" years={getModel().seasons.map((x) => x.year)} active={year} />
      <Plain>
        <p>
          Fantasy has a lot of luck in it. You can score the second-most points in the league and still lose because your opponent had their
          best week. This page measures that. It only counts the regular season and head-to-head games, not the bonus median game.
        </p>
      </Plain>

      <Section title="Luck table">
        <Scroll>
          <table className="tbl">
            <thead>
              <tr>
                <th>Team</th>
                <th className="r">Actual wins</th>
                <th className="r">Wins you earned</th>
                <th className="r">Luck</th>
                <th className="r">Points against</th>
                <th className="r">Schedule rank</th>
              </tr>
            </thead>
            <tbody>
              {byLuck.map((t) => (
                <tr key={t.rosterId}>
                  <td>
                    <p className="font-semibold">{t.teamName}</p>
                    <p className="text-sm text-fog">
                      <Chip id={t.ownerId} />
                    </p>
                  </td>
                  <td className="r num">{t.h2hWins + t.h2hTies / 2}</td>
                  <td className="r num">{f1(t.expectedWins)}</td>
                  <td className={`r num font-semibold ${t.luck > 0.5 ? "text-win" : t.luck < -0.5 ? "text-loss" : ""}`}>{signed(t.luck)}</td>
                  <td className="r num">{f1(t.pa)}</td>
                  <td className="r num">{paRank.findIndex((x) => x.rosterId === t.rosterId) + 1} of {paRank.length}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Scroll>
        <Plain>
          <p>
            <strong>Wins you earned</strong> is how many games your scores should have won if you played every team every week. <strong>Luck</strong>{" "}
            is actual wins minus earned wins. Green is lucky, red is unlucky. <strong>Schedule rank</strong> is how many points your opponents scored
            against you, ranked from most (1, hardest schedule) to least.
          </p>
        </Plain>
      </Section>

      <Section title="Schedule swap">
        <Scroll>
          <table className="tbl text-center">
            <thead>
              <tr>
                <th>Your scores</th>
                {ids.map((id) => (
                  <th key={id} className="!text-center">
                    {manager(id).name.slice(0, 7)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ids.map((a) => (
                <tr key={a}>
                  <td className="text-left font-semibold">
                    <Chip id={a} />
                  </td>
                  {ids.map((b) => {
                    const c = grid[a][b];
                    return (
                      <td
                        key={b}
                        className={`num ${a === b ? "font-bold ring-1 ring-inset ring-bulb/60" : ""}`}
                        style={{ background: shade(c.w, c.l) }}
                      >
                        {c.w}-{c.l}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </Scroll>
        <Plain title="How to read the swap">
          <p>
            Each row is a team and keeps its own scores all season. Each column is someone else&apos;s schedule. The box shows what that row team&apos;s
            record would have been if it had played the column team&apos;s opponents instead. The outlined box on the diagonal is the real record.
            If a row is mostly green, that team would have done well against almost any schedule. If it is mostly red, it needed the schedule it
            got.
          </p>
        </Plain>
      </Section>
      <Takeaway
        points={[
          byLuck[0].luck > 0.5 && `${byLuck[0].teamName} (${manager(byLuck[0].ownerId).name}) was the luckiest team: about ${f1(byLuck[0].luck)} more wins than its scores earned.`,
          byLuck.at(-1)!.luck < -0.5 &&
            `${byLuck.at(-1)!.teamName} (${manager(byLuck.at(-1)!.ownerId).name}) was the unluckiest: about ${f1(-byLuck.at(-1)!.luck)} fewer wins than its scores earned.`,
          `${paRank[0].teamName} faced the toughest schedule (${f1(paRank[0].pa)} points scored against it). ${paRank.at(-1)!.teamName} faced the easiest (${f1(paRank.at(-1)!.pa)}).`,
          "A team that scores a lot but has a losing record is usually better than it looks, and the reverse is true too.",
        ]}
      />
    </>
  );
}
