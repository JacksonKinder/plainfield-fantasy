import { getModel } from "@/lib/league";
import { draftLab, type DraftPick } from "@/lib/analytics";
import { draftVsAdp } from "@/lib/nfl";
import { manager } from "@/lib/league";
import { f1, signed } from "@/lib/format";
import { Chip, Plain, PageTitle, Scroll, Section, YearTabs } from "@/components/ui";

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
              We look at every pick and ask: how many regular-season fantasy points did that player score for the whole league? Then we compare
              it to what the picks around that spot (six before and six after) usually scored. A positive <strong>value</strong> means the pick
              beat the typical player at that spot. A negative one means it fell short.
              {d.partial && " This season is still in progress, so numbers are through the weeks played so far."}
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
                Total value adds up every pick&apos;s value, so it is the number of extra fantasy points a manager got from the draft compared to a
                typical draft. It measures the draft only, not trades or waivers afterward. The main value does not adjust for position, so quarterbacks taken late often look like huge wins because they score so many points in this league. The position-adjusted column fixes that by comparing each pick only to the nearest picks at the same position. Worst early pick only looks at the first ten rounds.
              </p>
            </Plain>
          </Section>

          {a && (
            <Section title="Against the market (ADP)">
              <Plain>
                <p>
                  ADP is <strong>average draft position</strong>: where a player usually goes in drafts across the internet (12-team PPR{a.drafts ? `, from ${a.drafts.toLocaleString()} drafts` : ""}). If a manager takes a player <em>earlier</em> than that, it is a <strong>reach</strong>. If
                  they get him <em>later</em>, it is a <strong>value</strong>. The gap is how many picks off the market they were. This says
                  nothing about whether the player was good. It only measures who followed the crowd and who did not. Matched {a.matched} of{" "}
                  {a.total} picks. The rest went later than the ADP list covers.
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
              <div className="mt-6 grid gap-6 lg:grid-cols-2">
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
              <p>A bust is an early pick that scored far fewer points than usual for that spot. Injuries cause many of these.</p>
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
                Each box counts how many players at that position were taken in that round. Darker means more. It shows when runs happen, such as
                everyone grabbing a quarterback or kicker at the same time. Avg points is how many fantasy points the average pick in that round
                scored.
              </p>
            </Plain>
          </Section>
        </>
      )}
    </>
  );
}
