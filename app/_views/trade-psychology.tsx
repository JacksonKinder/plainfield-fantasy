import { tradePsychology } from "@/lib/moves";
import { f1, pct, signed } from "@/lib/format";
import { Chip, NameLink, Plain, PageTitle, Scroll, Section, Takeaway } from "@/components/ui";
import { manager } from "@/lib/league";
import { MovesNetwork } from "@/components/MovesNetwork";

export const metadata = { title: "Trade psychology" };

export default function TradePsychology() {
  const t = tradePsychology();
  return (
    <>
      <PageTitle title="Trade psychology" sub="Who wins trades, and who loses them." />
      <Plain>
        <p>
          For every two-team trade we total the points each player scored from the trade week to the end of that season. A side&apos;s{" "}
          <strong>edge</strong> is half the gap between what it got and what it gave. <strong>Shark</strong> is the share of a manager&apos;s decided
          trades won, <strong>sucker</strong> the share lost. Fewer than 3 trades is marked small sample.
        </p>
      </Plain>

      <Section title="Who trades with whom">
        <MovesNetwork edges={t.pairs} />
        <p className="mt-3 text-sm text-fog">Line width shows how many trades. Line color shows who came out ahead over all of their trades together. Gray means dead even.</p>
      </Section>

      <Section title="Shark and sucker scores">
        <Scroll>
          <table className="tbl">
            <thead>
              <tr>
                <th>Manager</th>
                <th className="r">Trades</th>
                <th className="r">Won-lost</th>
                <th className="r">Shark score</th>
                <th className="r">Sucker score</th>
                <th className="r">Average gain</th>
                <th className="r">Average given</th>
                <th className="r">Net points</th>
              </tr>
            </thead>
            <tbody>
              {t.habits.map((h) => (
                <tr key={h.ownerId}>
                  <td>
                    <Chip id={h.ownerId} />
                    {h.small && <span className="ml-2 text-xs text-fog">small sample</span>}
                  </td>
                  <td className="r num">{h.trades}</td>
                  <td className="r num">
                    {h.won}-{h.lost}
                  </td>
                  <td className="r num">{pct(h.shark)}</td>
                  <td className="r num">{pct(h.sucker)}</td>
                  <td className="r num text-win">{h.won ? f1(h.avgGain) : "-"}</td>
                  <td className="r num text-loss">{h.lost ? f1(h.avgGiven) : "-"}</td>
                  <td className={`r num font-semibold ${h.net > 0 ? "text-win" : "text-loss"}`}>{signed(h.net)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Scroll>
      </Section>

      <Section title="Trade partners">
        <Scroll>
          <table className="tbl">
            <thead>
              <tr>
                <th>Pair</th>
                <th className="r">Trades</th>
                <th>Ahead</th>
                <th className="r">By (points)</th>
              </tr>
            </thead>
            <tbody>
              {t.pairs.map((p) => (
                <tr key={`${p.a}${p.b}`}>
                  <td>
                    <span className="flex flex-wrap items-center gap-x-2">
                      <Chip id={p.a} /> <span className="text-fog">and</span> <Chip id={p.b} />
                    </span>
                  </td>
                  <td className="r num">{p.n}</td>
                  <td>{p.ahead ? <NameLink id={p.ahead} /> : <span className="text-fog">Even</span>}</td>
                  <td className="r num">{f1(Math.abs(p.edgeA))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Scroll>
        {t.multi > 0 && <p className="mt-3 text-sm text-fog">{t.multi} trades with three or more teams are left out because there is no single partner.</p>}
      </Section>

      <Section title="Biggest fleecings">
        <ul className="space-y-3">
          {t.fleeces.map((f, i) => (
            <li key={i} className="rounded-md border border-chalk/10 bg-pitch/60 p-4">
              <p>
                <NameLink id={f.winner} /> <span className="text-fog">took</span> <NameLink id={f.loser} />{" "}
                <span className="text-fog">
                  in {f.season} week {f.week} for
                </span>{" "}
                <span className="num font-semibold text-win">{f1(f.edge)}</span> <span className="text-fog">points</span>
              </p>
              <p className="mt-1 text-sm text-fog">
                Got {f.got.join(", ") || "-"}. Gave {f.gave.join(", ") || "-"}.
              </p>
            </li>
          ))}
          {!t.fleeces.length && <li className="text-fog">No lopsided trades yet.</li>}
        </ul>
      </Section>
      {(() => {
        const solid = t.habits.filter((h) => !h.small);
        const shark = [...solid].sort((a, b) => b.shark - a.shark)[0];
        const sucker = [...solid].sort((a, b) => b.sucker - a.sucker)[0];
        const big = t.fleeces[0];
        return (
          <Takeaway
            points={[
              shark && `${manager(shark.ownerId).name} is the trade shark, winning ${pct(shark.shark)} of decided trades (${shark.won} of ${shark.won + shark.lost}).`,
              sucker && sucker.ownerId !== shark?.ownerId && `${manager(sucker.ownerId).name} loses the most, ${pct(sucker.sucker)} of decided trades.`,
              big && `The biggest fleecing: ${manager(big.winner).name} beat ${manager(big.loser).name} by ${f1(big.edge)} points in ${big.season} week ${big.week}.`,
              "Trades are scored by what happened after, so some losses were bad luck rather than a bad deal.",
            ]}
          />
        );
      })()}
    </>
  );
}
