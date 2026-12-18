import { tradeMarket, MIN_GAMES, type MarketSide } from "@/lib/market";
import { getModel, manager } from "@/lib/league";
import { f1, f2 } from "@/lib/format";
import { NameLink, Plain, PageTitle, Scroll, Section, Takeaway } from "@/components/ui";
import { MarketPlayers } from "@/components/MarketPlayers";

export const metadata = { title: "Trade market index" };

function Deal({ s }: { s: MarketSide }) {
  return (
    <li className="rounded-md border border-chalk/10 bg-pitch/60 p-4">
      <p className="text-sm text-fog">
        {s.season} week {s.week} · <NameLink id={s.ownerId} /> with {s.partners.map((id, i) => <span key={id}>{i > 0 && ", "}<NameLink id={id} /></span>)}
      </p>
      <p className="mt-2 text-win">
        Got: <MarketPlayers list={s.gets} />
      </p>
      <p className="text-loss">
        Gave: <MarketPlayers list={s.gives} />
      </p>
      <p className="num mt-1 text-sm">
        Paid {f1(s.paid)} for {f1(s.got)} · price ratio <span className="font-semibold text-bulb">{f2(s.ratio!)}</span> · return on price {f2(s.returnRatio!)}
      </p>
    </li>
  );
}

export default function TradeMarket() {
  const m = tradeMarket();
  const years = getModel().seasons.map((s) => s.year);
  const positions = m.index.map((c) => c.pos);
  const newest = [...m.priced].sort((a, b) => b.when - a.when);
  return (
    <>
      <PageTitle title="Trade market index" sub="What this league pays for each position." />
      <Plain>
        <p>
          A player&apos;s <strong>price</strong> is his points per game on league rosters before the trade week (he needs {MIN_GAMES}+ games, or he
          is left out). <strong>Paid</strong> is the total price a team gave, <strong>got</strong> the total it received, and the{" "}
          <strong>price ratio</strong> is paid divided by got. A position&apos;s <strong>index</strong> is the median ratio of trades where that position
          was the best player received: above 1.00 means the league pays a premium for it.
        </p>
        <p>
          <strong>Return on price</strong> is how the players received scored after the trade compared with their price. Above 1 means they scored more
          after than before. {m.priced.length} of {m.sides} trade sides are priced; draft picks are not.
        </p>
      </Plain>

      <Section title="The index by position">
        <Scroll>
          <table className="tbl">
            <thead>
              <tr>
                <th>Position</th>
                <th className="r">All seasons</th>
                {years.map((y) => (
                  <th key={y} className="r">
                    {y}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {positions.map((pos) => {
                const all = m.index.find((c) => c.pos === pos)!;
                return (
                  <tr key={pos}>
                    <td className="font-semibold">{pos}</td>
                    <td className="r num">
                      <span className={`font-semibold ${all.index > 1 ? "text-loss" : all.index < 1 ? "text-win" : ""}`}>{f2(all.index)}</span>{" "}
                      <span className="text-fog">({all.n})</span>
                    </td>
                    {m.seasons.map((s) => {
                      const c = s.index.find((x) => x.pos === pos);
                      return (
                        <td key={s.year} className="r num">
                          {c ? (
                            <>
                              {f2(c.index)} <span className="text-fog">({c.n})</span>
                            </>
                          ) : (
                            <span className="text-fog">-</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Scroll>
        <p className="mt-3 text-sm text-fog">The number in brackets is how many priced sides had that headline position. In the all seasons column, red is a premium and green a discount.</p>
        <div className="mt-6">
          <Scroll>
            <table className="tbl">
              <thead>
                <tr>
                  <th>Season</th>
                  <th className="r">Trades</th>
                  <th className="r">Trade sides</th>
                  <th className="r">Priced sides</th>
                  <th className="r">Players traded</th>
                  <th className="r">Unpriced players</th>
                </tr>
              </thead>
              <tbody>
                {m.seasons.map((s) => (
                  <tr key={s.year}>
                    <td className="num">{s.year}</td>
                    <td className="r num">{s.trades}</td>
                    <td className="r num">{s.sides}</td>
                    <td className="r num">{s.priced}</td>
                    <td className="r num">{s.players}</td>
                    <td className="r num">{s.unpriced}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Scroll>
        </div>
      </Section>

      <div className="grid gap-x-10 lg:grid-cols-2">
        <Section title="Priciest deals" note={<p className="mt-1 text-fog">The highest price ratios: the most paid per point of price received.</p>}>
          <ul className="space-y-3">
            {m.priciest.map((s) => (
              <Deal key={`${s.when}${s.ownerId}`} s={s} />
            ))}
          </ul>
        </Section>
        <Section title="Cheapest deals" note={<p className="mt-1 text-fog">The lowest price ratios: the most price received per point paid.</p>}>
          <ul className="space-y-3">
            {m.cheapest.map((s) => (
              <Deal key={`${s.when}${s.ownerId}`} s={s} />
            ))}
          </ul>
        </Section>
      </div>

      <Section title="What the buyers got back">
        <Scroll>
          <table className="tbl">
            <thead>
              <tr>
                <th>Headline position</th>
                <th className="r">Priced sides</th>
                <th className="r">Median return on price</th>
              </tr>
            </thead>
            <tbody>
              {m.returns.map((c) => (
                <tr key={c.pos}>
                  <td className="font-semibold">{c.pos}</td>
                  <td className="r num">{c.n}</td>
                  <td className={`r num font-semibold ${c.index >= 1 ? "text-win" : "text-loss"}`}>{f2(c.index)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Scroll>
        <div className="mt-6">
          <Scroll>
            <table className="tbl">
              <thead>
                <tr>
                  <th>When</th>
                  <th>Team</th>
                  <th>Received</th>
                  <th className="r">Paid</th>
                  <th className="r">Got</th>
                  <th className="r">Price ratio</th>
                  <th className="r">Hindsight</th>
                  <th className="r">Return on price</th>
                </tr>
              </thead>
              <tbody>
                {newest.map((s) => (
                  <tr key={`${s.when}${s.ownerId}`}>
                    <td className="num whitespace-nowrap">
                      {s.season} wk {s.week}
                    </td>
                    <td>
                      <NameLink id={s.ownerId} />
                    </td>
                    <td>
                      {s.gets
                        .filter((p) => p.price != null)
                        .map((p) => `${p.name} ${p.pos}`)
                        .join(", ")}
                    </td>
                    <td className="r num">{f1(s.paid)}</td>
                    <td className="r num">{f1(s.got)}</td>
                    <td className="r num">{f2(s.ratio!)}</td>
                    <td className="r num">{f1(s.hindsight)}</td>
                    <td className={`r num font-semibold ${s.returnRatio! >= 1 ? "text-win" : "text-loss"}`}>{f2(s.returnRatio!)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Scroll>
        </div>
        <p className="mt-3 text-sm text-fog">
          Every priced side, newest first. Received lists only the priced players, the ones that count toward got and hindsight. Hindsight is
          their combined points per game after the trade.
        </p>
      </Section>

      <Section title="Draft picks traded">
        {m.picks.length ? (
          <ul className="space-y-1">
            {m.picks.map((p, i) => (
              <li key={i}>
                {p.tradeSeason} week {p.week}: {p.season} round {p.round} pick, <NameLink id={p.from} /> to <NameLink id={p.to} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-fog">No draft picks have changed hands in a trade in any season on record. If one does, it shows up here, without a price.</p>
        )}
      </Section>
      {m.index.length > 0 && (() => {
        const rich = [...m.index].filter((c) => c.n >= 5).sort((a, b) => b.index - a.index);
        const top = rich[0];
        const low = rich.at(-1);
        const big = m.priciest[0];
        return (
          <Takeaway
            points={[
              top && `${top.pos} carries the biggest premium: managers pay ${f2(top.index)} points of price for every 1.00 they get back (${top.n} trades).`,
              low && low.pos !== top?.pos && `${low.pos} is the bargain position, at ${f2(low.index)}.`,
              big && `The steepest price paid was ${manager(big.ownerId).name} in ${big.season} week ${big.week}: ${f1(big.paid)} for ${f1(big.got)}.`,
              "A ratio near 1.00 means a fair swap. Big gaps usually come from a manager paying extra to fill a hole.",
            ]}
          />
        );
      })()}
    </>
  );
}
