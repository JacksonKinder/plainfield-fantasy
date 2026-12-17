import { MIN_PICKS, POOLED, POS_COLOR, VALUE_POS, roundValue } from "@/lib/formula";
import { f1, pct } from "@/lib/format";
import { LineChart } from "@/components/charts";
import { Plain, PageTitle, Scroll, Section } from "@/components/ui";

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
          This covers every QB, RB, WR and TE taken in the league&apos;s drafts from 2022 to 2026, {picks.length} picks in all. Kickers, defenses and other
          positions ({others.length} picks) are left out.{" "}
          {keepers === 0 ? "No pick in these drafts was a keeper, so keepers change nothing here." : `${keepers} picks were keepers and are counted like any other pick.`}
        </p>
        <p>
          Points per game is a player&apos;s regular-season points (the weeks before the playoffs start in week 15) while he sat on any league roster,
          divided by his games. A game is one of those weeks in which he scored anything; a week at exactly 0 counts as a bye or a week he did not play.
          A player with fewer than 2 games counts as 0. Points only exist for weeks a player was on a league roster, so time as a free agent is not
          counted.
        </p>
        <p>
          A hit is a player who finished in the top 12 at QB or TE, or the top 24 at RB or WR, by total regular-season points among all players drafted
          at his position that season. Hit rate is the share of picks that hit.
        </p>
        <p>
          The curves and the main table pool {span}. The best value round for a position is the round with the highest average points per game among
          rounds with at least {MIN_PICKS} picks at that position. Rounds with only a few picks swing a lot, so read the pick count. 2026 appears only in
          the season tables: its regular season is over but its playoffs are still going, and like every season here it uses regular-season points only.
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
    </>
  );
}
