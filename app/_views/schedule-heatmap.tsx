import { getModel, manager } from "@/lib/league";
import { scheduleDifficulty } from "@/lib/insights";
import { pct } from "@/lib/format";
import { Chip, Plain, PageTitle, Scroll, Section, Takeaway, YearTabs } from "@/components/ui";

export const dynamicParams = false;
export function generateStaticParams() {
  return getModel().seasons.map((s) => ({ year: String(s.year) }));
}

export async function generateMetadata({ params }: { params: Promise<{ year: string }> }) {
  return { title: `${(await params).year} schedule heatmap` };
}

const shade = (share: number) =>
  share >= 0.5 ? `rgb(61 240 176 / ${((share - 0.5) * 1.6).toFixed(2)})` : `rgb(255 122 147 / ${((0.5 - share) * 1.6).toFixed(2)})`;

export default async function Heatmap({ params }: { params: Promise<{ year: string }> }) {
  const year = Number((await params).year);
  const { ids, grid, rows } = scheduleDifficulty(year);
  const hardest = rows.slice(0, 3);
  const easiest = rows.slice(-3).reverse();
  return (
    <>
      <PageTitle title={`${year} schedule heatmap`} sub="Every team's scores against every team's schedule." />
      <YearTabs base="/luck-and-skill/schedule-heatmap" years={getModel().seasons.map((s) => s.year)} active={year} />
      <Plain>
        <p>
          Each row keeps its own scores. Each column is another team&apos;s schedule. A cell is the record the row team would have had on that
          schedule, and the outlined diagonal is the real record. Green is a winning record, red a losing one. Head-to-head games only.
        </p>
      </Plain>

      <Section title="Heatmap">
        <Scroll>
          <table className="tbl text-center" style={{ minWidth: 760 }}>
            <thead>
              <tr>
                <th>Scores of</th>
                {ids.map((id) => (
                  <th key={id} className="!text-center" data-tip={`${manager(id).name}'s schedule`} data-tap>
                    {manager(id).name.slice(0, 6)}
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
                    const g = c.w + c.l;
                    return (
                      <td
                        key={b}
                        className={`num ${a === b ? "font-bold ring-1 ring-inset ring-bulb/60" : ""}`}
                        style={{ background: g ? shade(c.w / g) : "transparent" }}
                        data-tap
                        data-tip={`${manager(a).name}'s scores on ${manager(b).name}'s schedule: ${c.w}-${c.l}`}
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
        <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-fog" aria-label="Legend">
          <span>Mostly losses</span>
          <span
            className="h-3 w-48 max-w-full rounded"
            style={{ background: `linear-gradient(90deg, ${shade(0.1)}, rgb(246 248 255 / 0.05) 50%, ${shade(0.9)})`, border: "1px solid rgb(246 248 255 / 0.2)" }}
          />
          <span>Mostly wins</span>
          <span className="num">(darker means further from 50%)</span>
        </div>
      </Section>

      <Section title="Hardest and easiest schedules">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {[
            ["Hardest", hardest, "text-loss"],
            ["Easiest", easiest, "text-win"],
          ].map(([title, list, color]) => (
            <div key={title as string} className="min-w-0 rounded-md border border-chalk/10 bg-pitch/60 p-4">
              <h3 className={`display text-2xl ${color}`}>{title as string}</h3>
              <ol className="mt-2 space-y-2">
                {(list as typeof rows).map((r) => (
                  <li key={r.ownerId} className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="min-w-0">
                      <Chip id={r.ownerId} />
                    </span>
                    <span className="num text-sm text-fog">
                      others would win {pct(r.easiness)}, real record {r.wins}-{r.losses}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
        <div className="mt-6">
          <Scroll>
            <table className="tbl">
              <thead>
                <tr>
                  <th>Difficulty rank</th>
                  <th>Schedule of</th>
                  <th className="r">Win rate of the other teams</th>
                  <th className="r">Real record</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.ownerId}>
                    <td className="num text-fog">{r.rank}</td>
                    <td>
                      <Chip id={r.ownerId} />
                    </td>
                    <td className="r num">{pct(r.easiness)}</td>
                    <td className="r num">
                      {r.wins}-{r.losses}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Scroll>
          <Plain title="How difficulty is measured">
            <p>We average what the other 11 teams would have won on each schedule. A lower win rate means a harder schedule, and rank 1 is the hardest.</p>
          </Plain>
        </div>
      </Section>
      {hardest[0] && easiest[0] && (
        <Takeaway
          points={[
            `${hardest[0].teamName} had the hardest schedule: an average team would have won only ${pct(hardest[0].easiness)} of its games on it. ${easiest[0].teamName} had the easiest, at ${pct(easiest[0].easiness)}.`,
            "A schedule alone rarely changes a team's place by much, but in a close playoff race a few wins can decide who gets in.",
          ]}
        />
      )}
    </>
  );
}
