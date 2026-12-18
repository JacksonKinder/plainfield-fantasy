import { tradePsychology } from "@/lib/moves";
import { f1, pct, signed } from "@/lib/format";
import { Chip, NameLink, Plain, PageTitle, Scroll, Section } from "@/components/ui";
import { MovesNetwork } from "@/components/MovesNetwork";

export const metadata = { title: "Trade psychology" };

export default function TradePsychology() {
  const t = tradePsychology();
  return (
    <>
      <PageTitle title="Trade psychology" sub="Who fleeces whom, and who keeps getting fleeced." />
      <Plain>
        <p>
          For every two-team trade we add up the points each player scored from the week of the trade to the end of that season. A side&apos;s{" "}
          <strong>edge</strong> is half the gap between what it received and what the other side received, so the winner&apos;s edge is the
          points won in that trade. Draft picks and future seasons are ignored.
        </p>
        <p>
          <strong>Shark score</strong> is the share of a manager&apos;s decided trades that he won. <strong>Sucker score</strong> is the share he
          lost. <strong>Average gain</strong> is the typical edge when he won, and <strong>average given</strong> is the typical edge handed over when he
          lost. Managers with fewer than 3 trades are marked small sample.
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
    </>
  );
}
