import { manager, teamIn } from "@/lib/league";
import { MIN_WEEKS, UPSET_BELOW, type Edition } from "@/lib/gazette";
import { f1, f2, rec } from "@/lib/format";

/** The method behind every edition, shown in the "In plain English" box. */
export function GazetteMethod() {
  return (
    <>
      <p>
        Each edition is a front page for one week, written from that week&apos;s real scores and moves. Headlines and sentences are filled in from
        templates, so every number in them is a real one.
      </p>
      <p>
        Lead story: the championship game if it was played that week. If not, a playoff game that knocked a team out of the title race (the closest
        one if there were several). If not, the biggest upset: the winner with the lowest win chance before the week, as long as that chance was under{" "}
        {UPSET_BELOW}%. If there was no upset, the team with the week&apos;s high score.
      </p>
      <p>
        Win chance: each team gets an expected score that is half its season average and half its average over its last six games, plus a spread equal
        to how much its weekly score swings (never less than 18 points). The two teams are compared on a bell curve. The model only reads regular season
        scores up to that point, so it never peeks at later weeks, and a team needs {MIN_WEEKS} weeks of scores before it gets a chance.
      </p>
      <p>
        Box scores: every game that counts that week, winner in bold. Consolation and placement games are left out. From 2023 on, regular season weeks
        also have a median game, where every score is compared with the middle score of the week. Standings: ranked by wins (a tie counts as half) and
        then points scored, median games included. Playoff editions show the final regular season standings.
      </p>
      <p>
        Classifieds: every player added that week by waiver claim or free-agent pickup, with the waiver bid when a claim had one. Obituaries: every
        player dropped in those same moves. Tenure is the run of weeks in a row he sat on that team&apos;s weekly roster up to the drop, and the points
        are everything he scored in those weeks, started or benched. Moves made by the commissioner are left out. Business: every completed trade that
        week.
      </p>
      <p>
        Weather: next week&apos;s games, with the favorite&apos;s win chance from the same model using scores through this week. 50 to 54% is fog,
        anyone&apos;s game. 55 to 69% is partly cloudy. 70 to 84% is sunny. 85% and up is a heat wave. There is no weather after a season&apos;s last week.
      </p>
    </>
  );
}

export function GazetteSheet({ e }: { e: Edition }) {
  const tn = (id: string) => teamIn(e.year, id)?.teamName ?? manager(id).name;
  const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;

  return (
    <article className="gz-sheet mx-auto mt-6 max-w-5xl rounded-md border border-chalk/15 p-4 shadow-xl sm:p-8">
      <div>
        <h2 className="gz-mast">The Plainfield Gazette</h2>
        <div className="gz-double mt-3 flex flex-col items-center justify-between gap-1 py-1.5 text-sm sm:flex-row">
          <p>
            {e.year} season, week {e.week}, {e.playoff ? `playoffs: ${e.round.toLowerCase()}` : "regular season"}
          </p>
          <p>Free to all twelve subscribers</p>
        </div>
      </div>

      <section className="mt-5" aria-labelledby="gz-lead">
        <p className="gz-kicker">Lead story: {e.lead.rule.toLowerCase()}</p>
        <h3 id="gz-lead" className="gz-headline">
          {e.lead.headline}
        </h3>
        <p className="mt-3 max-w-[72ch] text-[1.08rem]">{e.lead.body.join(" ")}</p>
      </section>

      <div className="gz-row gz-rule mt-6 pt-5">
        <section aria-labelledby="gz-box">
          <h3 id="gz-box" className="gz-h">
            Box scores
          </h3>
          <ul>
            {e.games.map((g, i) => (
              <li key={i} className="gz-item">
                {g.label && <p className="gz-small">{g.label}</p>}
                {[
                  [g.aId, g.aPts, g.bPts],
                  [g.bId, g.bPts, g.aPts],
                ].map(([id, pts, opp]) => (
                  <p key={id as string} className={`flex justify-between gap-3 ${(pts as number) > (opp as number) ? "font-bold" : ""}`}>
                    <span className="min-w-0 break-words">{tn(id as string)}</span>
                    <span className="num">{f2(pts as number)}</span>
                  </p>
                ))}
              </li>
            ))}
          </ul>
          {e.median && (
            <>
              <h4 className="gz-h4">Median game</h4>
              <p className="gz-small">
                Middle score of the week: <span className="num">{f2(e.median.value)}</span>
              </p>
              <table className="gz-tbl mt-1">
                <thead>
                  <tr>
                    <th scope="col">Team</th>
                    <th scope="col" className="r">
                      Score
                    </th>
                    <th scope="col" className="r">
                      Result
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {e.median.rows.map((r) => (
                    <tr key={r.ownerId}>
                      <td>{tn(r.ownerId)}</td>
                      <td className="r num">{f2(r.pts)}</td>
                      <td className={`r ${r.result === "W" ? "font-bold" : ""}`}>{r.result === "W" ? "Win" : r.result === "L" ? "Loss" : "Tie"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
        </section>

        <section aria-labelledby="gz-standings">
          <h3 id="gz-standings" className="gz-h">
            {e.standings.title}
          </h3>
          {e.standings.note && <p className="gz-small mb-2">{e.standings.note}</p>}
          <table className="gz-tbl">
            <thead>
              <tr>
                <th scope="col">#</th>
                <th scope="col">Team</th>
                <th scope="col" className="r">
                  Record
                </th>
                <th scope="col" className="r">
                  Points
                </th>
              </tr>
            </thead>
            <tbody>
              {e.standings.rows.map((r) => (
                <tr key={r.ownerId}>
                  <td className="num">{r.rank}</td>
                  <td>{r.teamName}</td>
                  <td className="r num">{rec(r.w, r.l, r.t)}</td>
                  <td className="r num">{f1(r.pf)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <div>
          <section aria-labelledby="gz-weather">
            <h3 id="gz-weather" className="gz-h">
              Weather
            </h3>
            {e.weather.week == null ? (
              <p>{e.weather.reason}</p>
            ) : (
              <>
                <p className="gz-small mb-2">
                  Forecast for week {e.weather.week}, {e.weather.round.toLowerCase()}.
                </p>
                <ul>
                  {e.weather.rows.map((f) => (
                    <li key={f.aId} className="gz-item">
                      <p className="font-bold">{f.condition}</p>
                      <p>
                        {tn(f.aId)} vs {tn(f.bId)}. {tn(f.favId)} <span className="num">{f.pct}%</span>.
                      </p>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>

          <section aria-labelledby="gz-business" className="mt-5">
            <h3 id="gz-business" className="gz-h">
              Business
            </h3>
            {e.deals.length ? (
              <ul>
                {e.deals.map((d, i) => (
                  <li key={i} className="gz-item">
                    <p className="font-bold">Trade between {d.sides.map((s) => tn(s.ownerId)).join(" and ")}</p>
                    {d.sides.map((s) => (
                      <p key={s.ownerId}>
                        To {tn(s.ownerId)}: {s.gets.length ? s.gets.join(", ") : "nothing listed"}.
                      </p>
                    ))}
                  </li>
                ))}
              </ul>
            ) : (
              <p>No trades were completed this week.</p>
            )}
          </section>
        </div>
      </div>

      <section className="gz-rule mt-6 pt-5" aria-labelledby="gz-ads">
        <h3 id="gz-ads" className="gz-h">
          Classifieds
        </h3>
        {e.ads.length ? (
          <ul className="gz-cols">
            {e.ads.map((a, i) => (
              <li key={i} className="gz-item">
                <p className="font-bold tracking-wide">WANTED: {a.pos}</p>
                <p>
                  {a.name}. {a.via === "waiver" ? "Claimed off waivers" : "Signed as a free agent"} by {tn(a.ownerId)}.
                  {a.bid != null && <> Bid: ${a.bid}.</>}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p>No players were added this week.</p>
        )}
      </section>

      <section className="gz-rule mt-6 pt-5" aria-labelledby="gz-obits">
        <h3 id="gz-obits" className="gz-h">
          Obituaries
        </h3>
        {e.obits.length ? (
          <ul className="gz-cols">
            {e.obits.map((o, i) => (
              <li key={i} className="gz-item">
                <p>
                  <span className="font-bold">{o.name}</span>, {o.pos}
                </p>
                <p>Survived by {tn(o.ownerId)}.</p>
                <p className="gz-small">
                  {o.weeks
                    ? `Tenure: ${plural(o.weeks, "week")} on the roster, ${f1(o.pts)} points while rostered.`
                    : "Tenure: dropped before a week on the roster."}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p>No players were dropped this week.</p>
        )}
      </section>
    </article>
  );
}
