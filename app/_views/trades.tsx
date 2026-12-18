import { trades } from "@/lib/analytics";
import { f1, signed, when } from "@/lib/format";
import { Chip, NameLink, Plain, PageTitle, Scroll, Section, Takeaway } from "@/components/ui";
import { manager } from "@/lib/league";

export const metadata = { title: "Trade ledger" };

export default function Trades() {
  const t = trades();
  return (
    <>
      <PageTitle title="Trade ledger" sub="Every trade, and who came out ahead." />
      <Plain>
        <p>
          For each trade we add up the points every player scored from the trade week to the end of that season and compare what each side got with
          what it gave up. The bigger gain wins. It judges the trade by what happened afterward and ignores draft picks and later seasons.
        </p>
      </Plain>

      <div className="grid gap-x-10 lg:grid-cols-[1.4fr_1fr]">
        <Section title="Who wins trades">
          <Scroll>
            <table className="tbl">
              <thead>
                <tr>
                  <th>Manager</th>
                  <th className="r">Trades</th>
                  <th className="r">Won-lost</th>
                  <th className="r">Net points</th>
                </tr>
              </thead>
              <tbody>
                {t.leaderboard.map((b) => (
                  <tr key={b.ownerId}>
                    <td>
                      <Chip id={b.ownerId} />
                    </td>
                    <td className="r num">{b.trades}</td>
                    <td className="r num">
                      {b.wins}-{b.losses}
                    </td>
                    <td className={`r num font-semibold ${b.net > 0 ? "text-win" : "text-loss"}`}>{signed(b.net)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Scroll>
        </Section>
        <Section title="Trading partners">
          <ul>
            {t.partners.map((p) => (
              <li key={`${p.a}${p.b}`} className="flex flex-wrap items-center justify-between gap-2 border-b border-chalk/10 py-2">
                <span className="flex flex-wrap items-center gap-2">
                  <Chip id={p.a} /> <span className="text-fog">and</span> <Chip id={p.b} />
                </span>
                <span className="num text-fog">{p.n} {p.n === 1 ? "trade" : "trades"}</span>
              </li>
            ))}
          </ul>
          <Plain>
            <p>Net points is the total gain or loss across all of a manager&apos;s trades. Partners shows who trades with whom the most.</p>
          </Plain>
        </Section>
      </div>

      <Section title="All trades, newest first">
        <ul className="space-y-3">
          {t.rows.map((r, i) => (
            <li key={i} className="rounded-md border border-chalk/10 bg-pitch/60 p-4">
              <p className="text-sm text-fog">
                {when(r.when)} · {r.season} week {r.week}
                {r.winner ? (
                  <>
                    {" "}
                    · winner by <span className="num text-chalk">{f1(r.margin)}</span> points
                  </>
                ) : (
                  " · too close to call"
                )}
              </p>
              <div className="mt-2 grid gap-4 sm:grid-cols-2">
                {r.sides.map((s) => (
                  <div key={s.ownerId} className={r.winner && r.winner !== s.ownerId ? "opacity-70" : ""}>
                    <p className="font-semibold">
                      <NameLink id={s.ownerId} />{" "}
                      {r.winner === s.ownerId && <span className="ml-1 rounded bg-bulb px-2 py-0.5 text-xs text-turf">winner</span>}
                    </p>
                    <p className="text-win">
                      Got: {s.gets.join(", ") || "-"} <span className="num text-fog">({f1(s.getPts)} pts)</span>
                    </p>
                    <p className="text-loss">
                      Gave: {s.gives.join(", ") || "-"} <span className="num text-fog">({f1(s.givePts)} pts)</span>
                    </p>
                    <p className="num text-sm text-fog">Net {signed(s.net)}</p>
                  </div>
                ))}
              </div>
              {r.picks.length > 0 && <p className="mt-2 text-sm text-fog">Draft picks: {r.picks.join("; ")}</p>}
            </li>
          ))}
          {!t.rows.length && <li className="text-fog">No trades yet.</li>}
        </ul>
      </Section>
      {t.leaderboard.length > 1 && (() => {
        const top = t.leaderboard[0];
        const bottom = t.leaderboard.at(-1)!;
        const decided = t.rows.filter((r) => r.winner).length;
        const close = t.rows.filter((r) => r.winner && r.margin < 20).length;
        return (
          <Takeaway
            points={[
              `${manager(top.ownerId).name} has come out ahead in trades the most: ${signed(top.net)} points over ${top.trades} trades. ${manager(bottom.ownerId).name} is at the bottom with ${signed(bottom.net)}.`,
              decided > 0 && `${close} of ${decided} decided trades were within 20 points, close to even over a whole season.`,
              "Trades are judged on how players scored afterward, so injuries and breakouts the trade partners could not see still count.",
            ]}
          />
        );
      })()}
    </>
  );
}
