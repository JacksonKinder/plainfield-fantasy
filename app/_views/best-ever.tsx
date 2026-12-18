import { bestEver, type PlayerSummary } from "@/lib/lists";
import { pLabel } from "@/lib/analytics";
import { manager } from "@/lib/league";
import { f1, f2, pct, signed } from "@/lib/format";
import { Chip, Plain, PageTitle, PlayerLink, Scroll, Section, Takeaway } from "@/components/ui";

function span(p: PlayerSummary) {
  const ys = p.seasons.map((s) => s.year);
  return ys.length ? (ys[0] === ys[ys.length - 1] ? `${ys[0]}` : `${ys[0]}-${ys[ys.length - 1]}`) : "";
}

function PlayerTable({ rows }: { rows: PlayerSummary[] }) {
  return (
    <Scroll>
      <table className="tbl">
        <thead>
          <tr>
            <th>#</th>
            <th>Player</th>
            <th>Years</th>
            <th className="r">Points as a starter</th>
            <th className="r">Starts</th>
            <th className="r">Best game</th>
            <th className="r">Owners</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((p, i) => (
            <tr key={p.pid}>
              <td className="num text-fog">{i + 1}</td>
              <td>
                <PlayerLink pid={p.pid} name={p.name} pos={p.pos} />
              </td>
              <td className="num text-fog">{span(p)}</td>
              <td className="r num font-semibold">{f1(p.startedPts)}</td>
              <td className="r num">{p.weeksStarted}</td>
              <td className="r num">{p.best ? f1(p.best.pts) : "-"}</td>
              <td className="r num">{p.owners.length}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Scroll>
  );
}

export const metadata = { title: "Best ever" };

export default function BestEver() {
  const b = bestEver();
  return (
    <>
      <PageTitle title="Best ever" sub="The greatest players, trades, picks and teams in league history." />
      <Plain>
        <p>
          Players are ranked by full PPR points scored <strong>while in a starting lineup</strong> since 2022. Trades and pickups are ranked by the
          points they produced.
        </p>
      </Plain>

      <Section title="Best players ever">
        <PlayerTable rows={b.bestPlayers} />
      </Section>

      <Section title="Best at each position">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {Object.entries(b.byPos).map(([pos, rows]) => (
            <div key={pos}>
              <h3 className="mb-2 font-semibold text-bulb">{pos}</h3>
              <Scroll>
                <table className="tbl">
                  <tbody>
                    {rows.map((p, i) => (
                      <tr key={p.pid}>
                        <td className="num text-fog">{i + 1}</td>
                        <td>
                          <PlayerLink pid={p.pid} name={p.name} />
                        </td>
                        <td className="num text-fog">{span(p)}</td>
                        <td className="r num font-semibold">{f1(p.startedPts)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Scroll>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Best single seasons by a player">
        <Scroll>
          <table className="tbl">
            <tbody>
              {b.seasons.map((x, i) => (
                <tr key={`${x.p.pid}${x.year}`}>
                  <td className="num text-fog">{i + 1}</td>
                  <td>
                    <PlayerLink pid={x.p.pid} name={x.p.name} pos={x.p.pos} />
                  </td>
                  <td className="num text-fog">{x.year}</td>
                  <td className="r num font-semibold">{f1(x.pts)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Scroll>
        <Plain>
          <p>Regular-season points only, counted while the player was on any team in the league.</p>
        </Plain>
      </Section>

      <Section title="Best single games by a player">
        <Scroll>
          <table className="tbl">
            <tbody>
              {b.games.map((g, i) => (
                <tr key={i}>
                  <td className="num text-fog">{i + 1}</td>
                  <td className="font-semibold">{pLabel(g.pid)}</td>
                  <td className="r num font-semibold text-bulb">{f1(g.pts)}</td>
                  <td>
                    <Chip id={g.ownerId} />
                  </td>
                  <td className="num text-fog">
                    {g.season} week {g.week}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Scroll>
      </Section>

      <Section title="Best trades ever">
        <ul className="space-y-3">
          {b.bestTrades.map((t, i) => (
            <li key={i} className="rounded-md border border-chalk/10 bg-pitch/60 p-4">
              <p className="text-sm text-fog">
                {t.season} week {t.week} · <span className="font-semibold text-bulb">{manager(t.winner!).name}</span> won by{" "}
                <span className="num">{f1(t.margin)}</span> points
              </p>
              <div className="mt-2 grid gap-4 sm:grid-cols-2">
                {t.sides.map((s) => (
                  <div key={s.ownerId}>
                    <p className="font-semibold">
                      <Chip id={s.ownerId} />
                    </p>
                    <p className="text-win">Got: {s.gets.join(", ") || "-"}</p>
                    <p className="text-loss">Gave: {s.gives.join(", ") || "-"}</p>
                    <p className="num text-sm text-fog">Net {signed(s.net)}</p>
                  </div>
                ))}
              </div>
            </li>
          ))}
        </ul>
        <Plain>
          <p>Each side's gain is the points its players scored from the trade week to the end of that season. Picks and later seasons are not counted.</p>
        </Plain>
      </Section>

      <Section title="Best waiver and free-agent adds ever">
        <Scroll>
          <table className="tbl">
            <tbody>
              {b.bestWaivers.map((p, i) => (
                <tr key={i}>
                  <td className="num text-fog">{i + 1}</td>
                  <td>
                    <PlayerLink pid={p.pid} name={pLabel(p.pid)} />
                  </td>
                  <td>
                    <Chip id={p.ownerId} />
                  </td>
                  <td className="num text-fog">
                    {p.season} wk {p.week} ({p.kind})
                  </td>
                  <td className="r num font-semibold">{f1(p.started)}</td>
                  <td className="r num text-fog">{p.weeksStarted} starts</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Scroll>
        <Plain>
          <p>Points the player scored while in the adding manager&apos;s starting lineup. A high number means the pickup became a real weekly starter.</p>
        </Plain>
      </Section>

      <Section title="Best draft picks ever">
        <Scroll>
          <table className="tbl">
            <tbody>
              {b.bestPicks.map((p, i) => (
                <tr key={`${p.year}${p.pick}`}>
                  <td className="num text-fog">{i + 1}</td>
                  <td className="font-semibold">
                    {p.name} <span className="font-normal text-fog">{p.pos}</span>
                  </td>
                  <td className="num text-fog">
                    {p.year} #{p.pick} (round {p.round})
                  </td>
                  <td>
                    <Chip id={p.ownerId} />
                  </td>
                  <td className="r num">{f1(p.pts)} pts</td>
                  <td className="r num font-semibold text-win">{signed(p.value)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Scroll>
        <Plain>
          <p>Value is the pick&apos;s season points minus what the picks around that spot usually scored. It is not adjusted for position.</p>
        </Plain>
      </Section>

      <Section title="Best drafts ever">
        <Scroll>
          <table className="tbl">
            <tbody>
              {b.bestDrafts.map((d, i) => (
                <tr key={`${d.year}${d.ownerId}`}>
                  <td className="num text-fog">{i + 1}</td>
                  <td>
                    <Chip id={d.ownerId} />
                  </td>
                  <td className="num text-fog">{d.year}</td>
                  <td className="r num font-semibold text-win">{signed(d.total)}</td>
                  <td>{d.best.name}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Scroll>
      </Section>

      <Section title="Greatest teams ever">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div>
            <h3 className="mb-2 font-semibold text-bulb">By all-play win rate</h3>
            <Scroll>
              <table className="tbl">
                <tbody>
                  {b.bestTeams.map((x, i) => (
                    <tr key={`${x.year}${x.t.rosterId}`}>
                      <td className="num text-fog">{i + 1}</td>
                      <td>
                        <p className="font-semibold">{x.t.teamName}</p>
                        <p className="text-sm text-fog">
                          <Chip id={x.t.ownerId} /> · {x.year}
                        </p>
                      </td>
                      <td className="r num font-semibold">{pct(x.allPlay)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Scroll>
          </div>
          <div>
            <h3 className="mb-2 font-semibold text-bulb">By points per week</h3>
            <Scroll>
              <table className="tbl">
                <tbody>
                  {b.bestScoring.map((x, i) => (
                    <tr key={`${x.year}${x.t.rosterId}`}>
                      <td className="num text-fog">{i + 1}</td>
                      <td>
                        <p className="font-semibold">{x.t.teamName}</p>
                        <p className="text-sm text-fog">
                          <Chip id={x.t.ownerId} /> · {x.year}
                        </p>
                      </td>
                      <td className="r num font-semibold">{f2(x.t.weeklyAvg)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Scroll>
          </div>
        </div>
        <Plain>
          <p>All-play win rate is how often a team would beat everyone else in a typical week, which removes schedule luck.</p>
        </Plain>
      </Section>

      <div className="grid gap-x-10 lg:grid-cols-2">
        <Section title="Most traveled players">
          <ul>
            {b.mostOwners.map((p) => (
              <li key={p.pid} className="flex items-center justify-between border-b border-chalk/10 py-2">
                <PlayerLink pid={p.pid} name={p.name} pos={p.pos} />
                <span className="num text-fog">{p.owners.length} owners</span>
              </li>
            ))}
          </ul>
        </Section>
        <Section title="Most drafted players">
          <ul>
            {b.mostDrafted.map((p) => (
              <li key={p.pid} className="flex items-center justify-between border-b border-chalk/10 py-2">
                <PlayerLink pid={p.pid} name={p.name} pos={p.pos} />
                <span className="num text-fog">drafted {p.drafted.length} times</span>
              </li>
            ))}
          </ul>
        </Section>
      </div>
      {(() => {
        const star = b.bestPlayers[0];
        const game = b.games[0];
        const trade = b.bestTrades[0];
        const team = b.bestTeams[0];
        return (
          <Takeaway
            points={[
              star && `${star.name} (${star.pos}) has scored the most as a starter in league history: ${f1(star.startedPts)} points over ${star.weeksStarted} starts.`,
              game && `The best single game by a player was ${pLabel(game.pid)} with ${f1(game.pts)} for ${manager(game.ownerId).name} in ${game.season} week ${game.week}.`,
              trade && trade.winner && `The most lopsided trade was won by ${manager(trade.winner).name} by ${f1(trade.margin)} points (${trade.season} week ${trade.week}).`,
              team && `The strongest team ever was ${team.t.teamName} in ${team.year}, which would have beaten ${pct(team.allPlay)} of the league in a typical week.`,
            ]}
          />
        );
      })()}
    </>
  );
}
