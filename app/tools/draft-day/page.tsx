import { adpBoard } from "@/lib/nfl";
import { keeperTable } from "@/lib/tools";
import { manager } from "@/lib/league";
import { MockDraft } from "@/components/MockDraft";
import { Chip, Plain, PageTitle, Scroll, Section } from "@/components/ui";
import { signed } from "@/lib/format";

export const metadata = { title: "Draft day" };

export default function DraftDay() {
  const b = adpBoard();
  const keepers = keeperTable();
  return (
    <>
      <PageTitle title="Draft day" sub="Practice your draft and find your best keeper." />
      <Section title="Mock draft">
        <Plain>
          <p>
            Pick your draft slot and start. The other eleven teams are bots that mostly take the best player left by ADP (average draft position),
            with some randomness. It is a snake draft, so the order reverses every round. Click a player when you are on the clock. The board uses the
            latest ADP available, which is {b.year}. Bots will not take a kicker before round 12.
          </p>
        </Plain>
        {b.rows.length ? <MockDraft board={b.rows.slice(0, 220)} year={b.year} /> : <p className="mt-4 text-fog">ADP data has not been loaded yet. Run npm run fetch-nfl.</p>}
      </Section>

      <Section title="Keeper helper">
        <Plain>
          <p>
            The league allows one keeper. A good keeper is a player you drafted late who now scores like an early pick. For each player we compare
            the round he was drafted in this season with the round his points a game say he is worth (his rank among all rostered players, 12 to a
            round). <strong>Bargain</strong> is drafted round minus worth. A big positive number means a steal. This assumes a keeper costs his draft
            round. Check your league&apos;s keeper rule before you decide.
          </p>
        </Plain>
        <div className="space-y-3">
          {keepers.map((k) => (
            <details key={k.ownerId} className="rounded-md border border-chalk/10 bg-pitch/60 px-4 py-3">
              <summary className="cursor-pointer font-semibold" style={{ color: manager(k.ownerId).color }}>
                {manager(k.ownerId).name}{" "}
                <span className="font-normal text-fog">
                  {k.rows[0] ? `best bargain: ${k.rows[0].name} (${signed(k.rows[0].surplus, 0)})` : "no drafted players"}
                </span>
              </summary>
              <div className="mt-3">
                <Scroll>
                  <table className="tbl">
                    <thead>
                      <tr>
                        <th>Player</th>
                        <th className="r">Drafted in round</th>
                        <th className="r">Worth round</th>
                        <th className="r">Bargain</th>
                        <th className="r">Points a game</th>
                      </tr>
                    </thead>
                    <tbody>
                      {k.rows.map((r) => (
                        <tr key={r.name}>
                          <td>
                            {r.name} <span className="text-fog">{r.pos}</span>
                          </td>
                          <td className="r num">{r.drafted}</td>
                          <td className="r num">{r.implied}</td>
                          <td className={`r num font-semibold ${r.surplus > 0 ? "text-win" : r.surplus < 0 ? "text-loss" : ""}`}>{signed(r.surplus, 0)}</td>
                          <td className="r num">{r.ppg.toFixed(1)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </Scroll>
                <p className="mt-2 text-sm text-fog">
                  <Chip id={k.ownerId} />
                </p>
              </div>
            </details>
          ))}
        </div>
      </Section>
    </>
  );
}
