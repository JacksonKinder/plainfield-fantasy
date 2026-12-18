import { trades } from "@/lib/analytics";
import { f1, signed, when } from "@/lib/format";
import { Chip, NameLink, Plain, PageTitle, Scroll, Section } from "@/components/ui";

export const metadata = { title: "Trade ledger" };

export default function Trades() {
  const t = trades();
  return (
    <>
      <PageTitle title="Trade ledger" sub="Every trade ever made, and who came out ahead." />
      <Plain>
        <p>
          For each trade we add up the fantasy points every player scored from the week of the trade to the end of that season, then compare what
          each manager received with what they gave up. The manager with the bigger gain &quot;won&quot; the trade. This judges the trade by what
          happened afterward, not by what anyone knew at the time. It ignores future seasons and draft picks, and it counts all of a player&apos;s
          points, even if the new owner left him on the bench.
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
    </>
  );
}
