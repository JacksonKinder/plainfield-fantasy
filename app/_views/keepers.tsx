import { keeperSheet } from "@/lib/moves";
import { manager } from "@/lib/league";
import { f1, signed } from "@/lib/format";
import { Chip, Plain, PageTitle, Scroll, Section } from "@/components/ui";

export const metadata = { title: "Keeper sheet" };

export default function Keepers() {
  const k = keeperSheet();
  if (!k) return <PageTitle title="Keeper sheet" sub="NFL data has not been loaded yet. Run npm run fetch-nfl." />;
  return (
    <>
      <PageTitle title="Keeper sheet" sub="Every roster ranked by keeper value, with each team's best keeper highlighted." />
      <Plain>
        <p>
          This builds on the keeper helper on the draft day page. <strong>Cost</strong> is the round a player was drafted in {k.year}.{" "}
          <strong>Worth</strong> is the round his points a game say he is worth (his rank among all rostered players, 12 to a round).{" "}
          <strong>Keeper value</strong> is cost minus worth, so a big positive number means a steal.
          {k.adp && (
            <>
              {" "}
              <strong>ADP round</strong> is the round the public market expected him to go in.
            </>
          )}{" "}
          Players added after the draft have no draft round, so they are listed without a value. Check your league&apos;s keeper rule before you
          decide.
        </p>
      </Plain>
      <Section title="Best keeper on each team">
        <Scroll>
          <table className="tbl">
            <thead>
              <tr>
                <th>Manager</th>
                <th>Player</th>
                <th className="r">Cost</th>
                <th className="r">Worth</th>
                <th className="r">Value</th>
                <th className="r">Points a game</th>
              </tr>
            </thead>
            <tbody>
              {k.best.map((b) => (
                <tr key={b.ownerId}>
                  <td>
                    <Chip id={b.ownerId} />
                  </td>
                  <td className="font-semibold">
                    {b.name} <span className="text-fog">{b.pos}</span>
                  </td>
                  <td className="r num">{b.drafted}</td>
                  <td className="r num">{b.worth}</td>
                  <td className={`r num font-semibold ${b.surplus > 0 ? "text-win" : "text-loss"}`}>{signed(b.surplus, 0)}</td>
                  <td className="r num">{f1(b.ppg)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Scroll>
      </Section>
      <Section title="Every roster">
        <div className="space-y-3">
          {k.teams.map((t) => (
            <details key={t.ownerId} className="rounded-md border border-chalk/10 bg-pitch/60 px-4 py-3">
              <summary className="cursor-pointer font-semibold" style={{ color: manager(t.ownerId).color }}>
                {manager(t.ownerId).name}{" "}
                <span className="font-normal text-fog">{t.rows[0] ? `best keeper: ${t.rows[0].name} (${signed(t.rows[0].surplus, 0)})` : "no drafted players"}</span>
              </summary>
              <div className="mt-3">
                <Scroll>
                  <table className="tbl">
                    <thead>
                      <tr>
                        <th className="r">Rank</th>
                        <th>Player</th>
                        <th className="r">Cost</th>
                        {k.adp && <th className="r">ADP round</th>}
                        <th className="r">Worth</th>
                        <th className="r">Value</th>
                        <th className="r">Points a game</th>
                      </tr>
                    </thead>
                    <tbody>
                      {t.rows.map((r, i) => (
                        <tr key={r.name} className={i === 0 ? "bg-bulb/10" : ""}>
                          <td className="r num">{i + 1}</td>
                          <td className="font-semibold">
                            {r.name} <span className="text-fog">{r.pos}</span>
                            {i === 0 && <span className="ml-2 rounded bg-bulb px-2 py-0.5 text-xs text-turf">best keeper</span>}
                          </td>
                          <td className="r num">{r.drafted}</td>
                          {k.adp && <td className="r num">{r.adpRound ?? "-"}</td>}
                          <td className="r num">{r.worth}</td>
                          <td className={`r num font-semibold ${r.surplus > 0 ? "text-win" : "text-loss"}`}>{signed(r.surplus, 0)}</td>
                          <td className="r num">{f1(r.ppg)}</td>
                        </tr>
                      ))}
                      {t.undrafted.map((r) => (
                        <tr key={r.name} className="text-fog">
                          <td className="r">-</td>
                          <td>
                            {r.name} <span>{r.pos}</span> <span className="text-xs">added after the draft</span>
                          </td>
                          <td className="r">-</td>
                          {k.adp && <td className="r">-</td>}
                          <td className="r">-</td>
                          <td className="r">-</td>
                          <td className="r num">{f1(r.ppg)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </Scroll>
              </div>
            </details>
          ))}
        </div>
      </Section>
    </>
  );
}
