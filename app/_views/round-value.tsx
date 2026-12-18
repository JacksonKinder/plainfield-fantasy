import { MIN_PICKS, POOLED, POS_COLOR, VALUE_POS, roundValue } from "@/lib/formula";
import { f1, pct } from "@/lib/format";
import { LineChart } from "@/components/charts";
import { Plain, PageTitle, Scroll, Section, Takeaway } from "@/components/ui";

export const metadata = { title: "Round value" };

export default function RoundValue() {
  const { picks, others, table, best, keepers, perSeason } = roundValue();
  const rounds = table.map((_, i) => i + 1);
  const span = `${POOLED[0]} to ${POOLED[POOLED.length - 1]}`;
  return (
    <>
      <PageTitle title="Round value" sub="What each draft round returns at QB, RB, WR and TE." />
      <Plain>
        <p>
          Every QB, RB, WR and TE drafted from {span} ({picks.length} picks), scored in this league&apos;s full PPR. Points per game is regular-season
          points while on a league roster divided by games played. A <strong>hit</strong> is a top-12 finish at QB or TE, or top-24 at RB or WR, among
          players drafted at that position that season. Rounds with only a few picks swing a lot, so check the pick count.
        </p>
      </Plain>

      <Section title="The curves" note={<p className="mt-2 text-fog">Average points per game by round, {span} pooled.</p>}>
        <LineChart
          series={VALUE_POS.map((pos, j) => ({ id: pos, label: pos, color: POS_COLOR[pos], values: table.map((r) => (r[j].ppg == null ? null : Math.round(r[j].ppg! * 10) / 10)) }))}
          labels={rounds.map((r) => `Rd ${r}`)}
          ariaLabel={`Average points per game by draft round for QB, RB, WR and TE, ${span}`}
          yMin={0}
          step={5}
        />
      </Section>

      <Section title="Best value round" note={<p className="mt-2 text-fog">The highest average points per game among rounds with at least {MIN_PICKS} picks, {span}.</p>}>
        <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {best.map((b) => (
            <li key={b.pos} className="rounded-lg border border-chalk/10 bg-pitch/60 p-4">
              <p className="text-sm font-semibold" style={{ color: POS_COLOR[b.pos] }}>
                {b.pos}
              </p>
              {b.best ? (
                <>
                  <p className="display mt-1 text-3xl">Round {b.best.round}</p>
                  <p className="mt-1 text-sm text-fog">
                    <span className="num text-chalk">{f1(b.best.ppg!)}</span> points per game, <span className="num text-chalk">{pct(b.best.hit!)}</span> hit
                    rate, <span className="num">{b.best.n}</span> picks
                  </p>
                </>
              ) : (
                <p className="mt-1 text-sm text-fog">No round has {MIN_PICKS} picks.</p>
              )}
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Round by position" note={<p className="mt-2 text-fog">Points per game, hit rate and number of picks for each round and position, {span} pooled.</p>}>
        <Scroll>
          <table className="tbl">
            <thead>
              <tr>
                <th rowSpan={2}>Round</th>
                {VALUE_POS.map((pos) => (
                  <th key={pos} colSpan={3} className="r" style={{ color: POS_COLOR[pos] }}>
                    {pos}
                  </th>
                ))}
              </tr>
              <tr>
                {VALUE_POS.map((pos) => [
                  <th key={`${pos}-p`} className="r font-normal text-fog">
                    Per game
                  </th>,
                  <th key={`${pos}-h`} className="r font-normal text-fog">
                    Hit
                  </th>,
                  <th key={`${pos}-n`} className="r font-normal text-fog">
                    Picks
                  </th>,
                ])}
              </tr>
            </thead>
            <tbody>
              {table.map((row, i) => (
                <tr key={i}>
                  <td className="num">{i + 1}</td>
                  {row.map((c, j) => [
                    <td key={`${j}-p`} className="r num">
                      {c.ppg == null ? "" : f1(c.ppg)}
                    </td>,
                    <td key={`${j}-h`} className="r num">
                      {c.hit == null ? "" : pct(c.hit)}
                    </td>,
                    <td key={`${j}-n`} className="r num text-fog">
                      {c.n}
                    </td>,
                  ])}
                </tr>
              ))}
            </tbody>
          </table>
        </Scroll>
      </Section>

      <Section title="Season by season" note={<p className="mt-2 text-fog">Average points per game by round, with the number of picks in brackets.</p>}>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {perSeason.map((s) => (
            <div key={s.year} className="min-w-0">
              <h3 className="text-lg font-semibold">
                <span className="num">{s.year}</span>
                {!s.complete && <span className="ml-2 text-sm font-normal text-fog">Regular season only, playoffs in progress</span>}
              </h3>
              <div className="mt-2">
                <Scroll>
                  <table className="tbl">
                    <thead>
                      <tr>
                        <th>Round</th>
                        {VALUE_POS.map((pos) => (
                          <th key={pos} className="r">
                            {pos}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {s.table.map((row, i) => (
                        <tr key={i}>
                          <td className="num">{i + 1}</td>
                          {row.map((c, j) => (
                            <td key={j} className="r num">
                              {c.ppg == null ? "" : (
                                <>
                                  {f1(c.ppg)} <span className="text-fog">({c.n})</span>
                                </>
                              )}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </Scroll>
              </div>
            </div>
          ))}
        </div>
      </Section>
      {(() => {
        const found = best.filter((b) => b.best);
        const top = [...found].sort((a, b) => b.best!.ppg! - a.best!.ppg!)[0];
        const early = table.slice(0, 3);
        const rb = VALUE_POS.indexOf("RB");
        const rbRd1 = rb >= 0 ? early[0]?.[rb] : null;
        return (
          <Takeaway
            points={[
              top && `The best points per game came from ${top.pos}s taken in round ${top.best!.round}: ${f1(top.best!.ppg!)} a game, with ${pct(top.best!.hit!)} finishing in the top group.`,
              rbRd1 && rbRd1.hit != null && `Round 1 running backs hit ${pct(rbRd1.hit)} of the time (${rbRd1.n} picks), so even early picks are far from sure things.`,
              "Use the curves to see where a position falls off. The round where a line drops is the round to look at another position.",
            ]}
          />
        );
      })()}
    </>
  );
}
