import { getModel, manager } from "@/lib/league";
import { draftLab, type DraftPick } from "@/lib/analytics";
import { draftVsAdp } from "@/lib/nfl";
import { f1, signed } from "@/lib/format";
import { Chip, Plain, PageTitle, Scroll, Section, Takeaway, YearTabs } from "@/components/ui";

export const dynamicParams = false;
export function generateStaticParams() {
  return getModel().seasons.map((s) => ({ year: String(s.year) }));
}

function PickTable({ rows }: { rows: DraftPick[] }) {
  return (
    <Scroll>
      <table className="tbl">
        <thead>
          <tr>
            <th>Pick</th>
            <th>Player</th>
            <th>Drafted by</th>
            <th className="r">Points</th>
            <th className="r">Typical at that spot</th>
            <th className="r">Value</th>
            <th className="r">At position</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((p) => (
            <tr key={p.pick}>
              <td className="num text-fog">
                {p.round}.{String(((p.pick - 1) % 12) + 1).padStart(2, "0")} (#{p.pick})
              </td>
              <td className="font-semibold">
                {p.name} <span className="text-fog">{p.pos}</span>
              </td>
              <td>
                <Chip id={p.ownerId} />
              </td>
              <td className="r num">{f1(p.pts)}</td>
              <td className="r num">{f1(p.expected)}</td>
              <td className={`r num font-semibold ${p.value > 0 ? "text-win" : "text-loss"}`}>{signed(p.value)}</td>
              <td className={`r num ${p.posValue > 0 ? "text-win" : "text-loss"}`}>{signed(p.posValue)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Scroll>
  );
}

export async function generateMetadata({ params }: { params: Promise<{ year: string }> }) {
  const { year } = await params;
  return { title: `${year} draft lab` };
}

export default async function DraftLab({ params }: { params: Promise<{ year: string }> }) {
  const year = Number((await params).year);
  const d = draftLab(year);
  const a = draftVsAdp(year);
  return (
    <>
      <PageTitle title={`${year} draft lab`} sub="Who drafted well, and which picks paid off?" />
      <YearTabs base="/drafts/draft-lab" years={getModel().seasons.map((s) => s.year)} active={year} />
      {!d ? (
        <p className="mt-8 text-fog">No draft data for this season.</p>
      ) : (
        <>
          <Plain>
            <p>
              A pick&apos;s <strong>value</strong> is the regular-season points that player scored on any team in the league, minus the average of the 12
              picks around his spot (six before and six after). Positive means he beat a typical player taken there.
              {d.partial && " This season is not over, so it counts the weeks played so far."}
            </p>
          </Plain>

          <Section title="Draft grades">
            <Scroll>
              <table className="tbl">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Manager</th>
                    <th className="r">Total value</th>
                    <th className="r">Position-adjusted</th>
                    <th className="r">Per pick</th>
                    <th>Best pick</th>
                    <th>Worst early pick</th>
                  </tr>
                </thead>
                <tbody>
                  {d.grades.map((g, i) => (
                    <tr key={g.ownerId}>
                      <td className="num text-fog">{i + 1}</td>
                      <td>
                        <Chip id={g.ownerId} />
                      </td>
                      <td className={`r num font-semibold ${g.total > 0 ? "text-win" : "text-loss"}`}>{signed(g.total)}</td>
                      <td className={`r num ${g.totalPos > 0 ? "text-win" : "text-loss"}`}>{signed(g.totalPos)}</td>
                      <td className="r num">{signed(g.avg)}</td>
                      <td>
                        {g.best.name} <span className="num text-win">{signed(g.best.value)}</span>
                      </td>
                      <td>
                        {g.worst ? (
                          <>
                            {g.worst.name} <span className="num text-loss">{signed(g.worst.value)}</span>
                          </>
                        ) : (
                          "-"
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Scroll>
            <Plain>
              <p>
                Total value adds up every pick&apos;s value, so it is the extra points a manager got from the draft alone. Late quarterbacks often look
                like huge wins because they score so much in this league, so position-adjusted compares each pick only with the 6 nearest picks at his
                position. Worst early pick looks only at rounds 1 to 10.
              </p>
            </Plain>
          </Section>

          {a && (
            <Section title="Against the market (ADP)">
              <Plain>
                <p>
                  <strong>ADP</strong> (average draft position) is where a player usually goes in 12-team PPR drafts
                  {a.drafts ? `, from ${a.drafts.toLocaleString()} drafts` : ""}, and taking him earlier is a <strong>reach</strong>, later a{" "}
                  <strong>value</strong>. Only gaps of more than 8 picks count toward the reach and value totals. This shows who followed the crowd, not
                  who picked well, for the {a.matched} of {a.total} picks on the ADP list.
                </p>
              </Plain>
              <Scroll>
                <table className="tbl">
                  <thead>
                    <tr>
                      <th>Manager</th>
                      <th className="r">Net vs market</th>
                      <th className="r">Reaches</th>
                      <th className="r">Values</th>
                      <th>Biggest reach</th>
                      <th>Biggest value</th>
                    </tr>
                  </thead>
                  <tbody>
                    {a.managers.map((m) => (
                      <tr key={m.ownerId}>
                        <td>
                          <Chip id={m.ownerId} />
                        </td>
                        <td className={`r num font-semibold ${m.net > 0 ? "text-win" : "text-loss"}`}>{signed(m.net, 0)}</td>
                        <td className="r num">{m.reaches}</td>
                        <td className="r num">{m.values}</td>
                        <td>
                          {m.biggestReach.name} <span className="num text-loss">{signed(m.biggestReach.gap, 0)}</span>
                        </td>
                        <td>
                          {m.biggestValue.name} <span className="num text-win">{signed(m.biggestValue.gap, 0)}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Scroll>
              <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div>
                  <h3 className="mb-2 font-semibold text-bulb">Biggest reaches</h3>
                  <Scroll>
                    <table className="tbl">
                      <tbody>
                        {a.reaches.map((p) => (
                          <tr key={p.pick}>
                            <td className="num text-fog">#{p.pick}</td>
                            <td className="font-semibold">{p.name}</td>
                            <td>{manager(p.ownerId).name}</td>
                            <td className="r num text-fog">ADP {p.adp.toFixed(1)}</td>
                            <td className="r num font-semibold text-loss">{signed(p.gap, 0)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </Scroll>
                </div>
                <div>
                  <h3 className="mb-2 font-semibold text-bulb">Biggest values</h3>
                  <Scroll>
                    <table className="tbl">
                      <tbody>
                        {a.values.map((p) => (
                          <tr key={p.pick}>
                            <td className="num text-fog">#{p.pick}</td>
                            <td className="font-semibold">{p.name}</td>
                            <td>{manager(p.ownerId).name}</td>
                            <td className="r num text-fog">ADP {p.adp.toFixed(1)}</td>
                            <td className="r num font-semibold text-win">{signed(p.gap, 0)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </Scroll>
                </div>
              </div>
              <p className="mt-4 text-sm text-fog">
                ADP data from <a className="text-bulb underline" href="https://fantasyfootballcalculator.com">Fantasy Football Calculator</a>.
              </p>
            </Section>
          )}

          <Section title="Biggest steals">
            <PickTable rows={d.steals} />
          </Section>
          <Section title="Biggest busts (first eight rounds)">
            <PickTable rows={d.busts} />
            <Plain>
              <p>A bust is a pick in the first eight rounds that scored far fewer points than usual for its spot.</p>
            </Plain>
          </Section>

          <Section title="What each round was spent on">
            <Scroll>
              <table className="tbl">
                <thead>
                  <tr>
                    <th>Round</th>
                    {d.positions.map((p) => (
                      <th key={p} className="r">
                        {p}
                      </th>
                    ))}
                    <th className="r">Avg points</th>
                  </tr>
                </thead>
                <tbody>
                  {d.mix.map((r) => (
                    <tr key={r.round}>
                      <td className="num">{r.round}</td>
                      {d.positions.map((p) => (
                        <td key={p} className="r num" style={{ background: r.counts[p] ? `rgb(255 132 51 / ${Math.min(0.55, r.counts[p] * 0.045)})` : undefined }}>
                          {r.counts[p] || ""}
                        </td>
                      ))}
                      <td className="r num">{f1(r.avgPts)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Scroll>
            <Plain>
              <p>
                Each box counts the players taken at that position in that round, and darker means more. Avg points is what the average pick in that
                round scored.
              </p>
            </Plain>
          </Section>
          {(() => {
            const top = d.grades[0];
            const low = d.grades.at(-1)!;
            const posTop = [...d.grades].sort((x, y) => y.totalPos - x.totalPos)[0];
            const steal = d.steals[0];
            const bust = d.busts[0];
            const late = d.steals.filter((p) => p.round >= 8).length;
            return (
              <Takeaway
                points={[
                  `${manager(top.ownerId).name} had the best draft, ${f1(top.total)} points better than typical picks at the same spots.`,
                  low.total < 0 && `${manager(low.ownerId).name} had the worst, ${f1(-low.total)} points short.`,
                  posTop.ownerId !== top.ownerId && `Adjusted for position, ${manager(posTop.ownerId).name} comes out on top instead.`,
                  steal && bust && `The best pick was ${steal.name} in round ${steal.round} (${signed(steal.value)}). The worst early pick was ${bust.name} in round ${bust.round} (${signed(bust.value)}).`,
                  d.steals.length > 0 &&
                    (late * 2 >= d.steals.length
                      ? `${late} of the ${d.steals.length} biggest steals came in round 8 or later, so the draft is not decided in the first few rounds.`
                      : `Only ${late} of the ${d.steals.length} biggest steals came in round 8 or later, so the early rounds mattered most this year.`),
                ]}
              />
            );
          })()}
        </>
      )}
    </>
  );
}
