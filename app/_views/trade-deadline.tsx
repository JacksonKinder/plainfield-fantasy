import { BUY_LINE, MIN_GAMES, WINDOW_WEEKS, deadlineReport, deadlineSummary, type Role } from "@/lib/market";
import { getModel, manager } from "@/lib/league";
import { f1, rec, signed } from "@/lib/format";
import { Chip, NameLink, Plain, PageTitle, Scroll, Section, Takeaway, YearTabs } from "@/components/ui";
import { MarketPlayers } from "@/components/MarketPlayers";

export const dynamicParams = false;
export function generateStaticParams() {
  return getModel().seasons.map((s) => ({ year: String(s.year) }));
}

export async function generateMetadata({ params }: { params: Promise<{ year: string }> }) {
  const { year } = await params;
  return { title: `${year} trade deadline` };
}

const ROLE_LABEL: Record<Role, string> = { buyer: "Buyer", holder: "Holder", seller: "Seller" };
const ROLE_CLASS: Record<Role, string> = { buyer: "text-win", holder: "text-fog", seller: "text-loss" };

export default async function TradeDeadline({ params }: { params: Promise<{ year: string }> }) {
  const year = Number((await params).year);
  const d = deadlineReport(year);
  const summary = deadlineSummary();
  const seasons = getModel().seasons;
  const done = seasons.filter((s) => s.complete).map((s) => s.year);
  return (
    <>
      <PageTitle title={`${year} trade deadline`} sub="Who bought, who sold, and how it worked out." />
      <YearTabs base="/trade-center/trade-deadline" years={seasons.map((s) => s.year)} active={year} />
      <Plain>
        <p>
          The {year} deadline was week {d.deadline} (week 11 for 2022 to 2024, week 12 from 2025). We count trades from weeks {d.from} to {d.deadline}.
          A player&apos;s <strong>price</strong> is his points per game before the trade (he needs {MIN_GAMES}+ games). A team&apos;s <strong>net</strong>{" "}
          is the price it received minus the price it gave. <strong>Buyers</strong> netted +{BUY_LINE} or more, <strong>sellers</strong> -{BUY_LINE} or
          less, everyone else is a <strong>holder</strong>.
        </p>
        <p>
          Standing is the record and rank after week {d.standingsWeek} (median game counted from 2023). <strong>Contenders</strong> held a playoff spot
          at the time. <strong>Scoring change</strong> is points per game in weeks {d.deadline + 1} to {d.lastRegular} minus weeks 1 to {d.deadline}.
          {!d.complete && " Final places appear when the season ends."}
        </p>
      </Plain>

      <Section title="Every team at the deadline">
        <Scroll>
          <table className="tbl">
            <thead>
              <tr>
                <th>Team</th>
                <th className="r">Record</th>
                <th className="r">Rank</th>
                <th className="r">Trades</th>
                <th className="r">Received</th>
                <th className="r">Given</th>
                <th className="r">Net</th>
                <th>Role</th>
                <th>Playoffs</th>
                <th className="r">Final place</th>
                <th className="r">Before</th>
                <th className="r">After</th>
                <th className="r">Scoring change</th>
              </tr>
            </thead>
            <tbody>
              {d.rows.map((r) => (
                <tr key={r.ownerId}>
                  <td>
                    <Chip id={r.ownerId} />
                  </td>
                  <td className="r num">{rec(r.w, r.l, r.t)}</td>
                  <td className="r num">{r.rank}</td>
                  <td className="r num">{r.deals.length}</td>
                  <td className="r num">{f1(r.received)}</td>
                  <td className="r num">{f1(r.given)}</td>
                  <td className="r num font-semibold">{signed(r.net)}</td>
                  <td className={`font-semibold ${ROLE_CLASS[r.role]}`}>{ROLE_LABEL[r.role]}</td>
                  <td>{r.madePlayoffs ? "Yes" : "No"}</td>
                  <td className="r num">{r.place ?? "-"}</td>
                  <td className="r num">{f1(r.ppgBefore)}</td>
                  <td className="r num">{f1(r.ppgAfter)}</td>
                  <td className={`r num font-semibold ${r.ppgChange >= 0 ? "text-win" : "text-loss"}`}>{signed(r.ppgChange)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Scroll>
        <p className="mt-3 text-sm text-fog">
          Teams in order of their rank at the deadline. Received, given and net are in points per game of price. Before and after are the
          team&apos;s own points per game.
        </p>
      </Section>

      <Section title="Contenders and pretenders">
        <Scroll>
          <table className="tbl">
            <thead>
              <tr>
                <th>At the deadline</th>
                {d.grid[0].cells.map((c) => (
                  <th key={c.role} className="r">
                    {ROLE_LABEL[c.role]}s
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {d.grid.map((g) => (
                <tr key={String(g.contender)}>
                  <td className="font-semibold">{g.contender ? `Contenders (top ${d.playoffTeams})` : "Pretenders"}</td>
                  {g.cells.map((c) => (
                    <td key={c.role} className="r num">
                      {c.teams ? (
                        <>
                          {c.teams} {c.teams === 1 ? "team" : "teams"}, <span className="text-bulb">{c.playoffs}</span> made the playoffs
                        </>
                      ) : (
                        <span className="text-fog">-</span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </Scroll>
      </Section>

      <Section title={`Trades in weeks ${d.from} to ${d.deadline}`}>
        {d.trades.length ? (
          <ul className="space-y-3">
            {d.trades.map((t) => (
              <li key={t.when} className="rounded-md border border-chalk/10 bg-pitch/60 p-4">
                <p className="text-sm text-fog">Week {t.week}</p>
                <div className="mt-2 grid gap-4 sm:grid-cols-2">
                  {t.sides.map((s) => (
                    <div key={s.ownerId}>
                      <p className="font-semibold">
                        <NameLink id={s.ownerId} />
                      </p>
                      <p className="text-win">
                        Got: <MarketPlayers list={s.gets} />
                      </p>
                      <p className="text-loss">
                        Gave: <MarketPlayers list={s.gives} />
                      </p>
                      <p className="num text-sm text-fog">Net {signed(s.got - s.paid)}</p>
                    </div>
                  ))}
                </div>
                {t.picks.length > 0 && <p className="mt-2 text-sm text-fog">Draft picks also moved. They are not priced.</p>}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-fog">
            No trades were completed in weeks {d.from} to {d.deadline}, so every team was a holder.
          </p>
        )}
      </Section>

      <Section
        title="Every deadline, all seasons"
        note={
          <p className="mt-1 text-fog">
            Every team at every deadline from {seasons[0].year} to {seasons[seasons.length - 1].year}. Final places and titles count finished
            seasons only ({done.join(", ")}).
          </p>
        }
      >
        <Scroll>
          <table className="tbl">
            <thead>
              <tr>
                <th>Role</th>
                <th className="r">Teams</th>
                <th className="r">Contenders</th>
                <th className="r">Made playoffs</th>
                <th className="r">Average final place</th>
                <th className="r">Titles</th>
                <th className="r">Average scoring change</th>
              </tr>
            </thead>
            <tbody>
              {summary.map((s) => (
                <tr key={s.role}>
                  <td className={`font-semibold ${ROLE_CLASS[s.role]}`}>{ROLE_LABEL[s.role]}s</td>
                  <td className="r num">{s.teams}</td>
                  <td className="r num">{s.contenders}</td>
                  <td className="r num">{s.playoffs}</td>
                  <td className="r num">
                    {s.avgPlace == null ? "-" : f1(s.avgPlace)} <span className="text-fog">({s.placed})</span>
                  </td>
                  <td className="r num">{s.titles}</td>
                  <td className={`r num font-semibold ${s.ppgChange >= 0 ? "text-win" : "text-loss"}`}>{signed(s.ppgChange)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Scroll>
        <p className="mt-3 text-sm text-fog">The number in brackets is how many teams had a final place.</p>
      </Section>
      {(() => {
        const buyers = d.rows.filter((r) => r.role === "buyer");
        const sellers = d.rows.filter((r) => r.role === "seller");
        const biggest = [...d.rows].sort((a, b) => Math.abs(b.net) - Math.abs(a.net))[0];
        const b = summary.find((s) => s.role === "buyer");
        const h = summary.find((s) => s.role === "holder");
        return (
          <Takeaway
            points={[
              `${buyers.length} ${buyers.length === 1 ? "team" : "teams"} bought and ${sellers.length} sold in ${year}.`,
              biggest && Math.abs(biggest.net) >= BUY_LINE && `${manager(biggest.ownerId).name} made the biggest move, ${biggest.net > 0 ? "buying" : "selling"} ${f1(Math.abs(biggest.net))} points per game of price.`,
              b && h && b.teams > 0 && h.teams > 0 && `Over all seasons, buyers changed their scoring by ${signed(b.ppgChange)} points a game after the deadline, holders by ${signed(h.ppgChange)}.`,
              "A deadline trade rarely changes a season: judge it by the scoring change, not the headline.",
            ]}
          />
        );
      })()}
    </>
  );
}
