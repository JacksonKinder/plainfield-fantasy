import { BANDS, DNA_POS, draftDna } from "@/lib/identity";
import { Chip, NameLink, Plain, PageTitle, Section, Takeaway } from "@/components/ui";
import { manager } from "@/lib/league";

export const metadata = { title: "Draft DNA" };

const f = (n: number | null) => (n == null ? "never" : `round ${n.toFixed(1)}`);

export default function DraftDna() {
  const rows = draftDna();
  return (
    <>
      <PageTitle title="Draft DNA" sub="What each manager takes, and when." />
      <Plain>
        <p>
          Draft DNA is the share of picks at each position in each stretch of the draft, over every season. <strong>Draft twin</strong> is the
          manager whose mix is closest, compared with the league average.
        </p>
      </Plain>
      <Section title="Fingerprints">
        <ul className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {rows.map((d) => (
            <li key={d.id} className="min-w-0 rounded-lg border border-chalk/10 bg-pitch/60 p-4">
              <p className="text-lg font-semibold">
                <Chip id={d.id} />
              </p>
              <p className="mt-1 text-sm text-fog">
                {d.drafts} drafts, {d.picks} picks.{" "}
                {d.reach != null && <>Takes players {d.reach >= 0 ? `${d.reach.toFixed(1)} picks earlier` : `${Math.abs(d.reach).toFixed(1)} picks later`} than market ADP on average. </>}
                First QB: {f(d.firstQb)}. First TE: {f(d.firstTe)}.
              </p>
              <div className="mt-2 overflow-x-auto">
                <table className="tbl">
                  <thead>
                    <tr>
                      <th>Picks</th>
                      {DNA_POS.map((p) => (
                        <th key={p} className="r">
                          {p}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {BANDS.map((b, i) => (
                      <tr key={b.key}>
                        <td>{b.label}</td>
                        {DNA_POS.map((_, j) => (
                          <td key={j} className="r num">
                            {Math.round(d.share[i][j] * 100)}%
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {d.twin && (
                <p className="mt-2 text-sm">
                  Draft twin:{" "}
                  {d.twin.sim > 0 ? (
                    <>
                      <NameLink id={d.twin.id} /> <span className="num text-bulb">{d.twin.sim}%</span>
                    </>
                  ) : (
                    <span className="text-fog">no close match in the league</span>
                  )}
                </p>
              )}
            </li>
          ))}
        </ul>
      </Section>
      {(() => {
        const qb = rows.filter((d) => d.firstQb != null).sort((a, b) => a.firstQb! - b.firstQb!);
        const reach = rows.filter((d) => d.reach != null).sort((a, b) => a.reach! - b.reach!);
        const close = [...reach].sort((a, b) => Math.abs(a.reach!) - Math.abs(b.reach!))[0];
        const twin = rows.filter((d) => d.twin && d.twin.sim > 0).sort((a, b) => b.twin!.sim - a.twin!.sim)[0];
        return (
          <Takeaway
            points={[
              qb[0] && `${manager(qb[0].id).name} takes a quarterback earliest, on average in ${f(qb[0].firstQb)}. ${manager(qb.at(-1)!.id).name} waits the longest, until ${f(qb.at(-1)!.firstQb)}.`,
              reach.length > 1 && `${manager(reach[0].id).name} reaches the most, taking players ${Math.abs(reach[0].reach!).toFixed(1)} picks ${reach[0].reach! < 0 ? "earlier" : "later"} than market ADP on average. ${manager(close.id).name} sticks closest to the market (${Math.abs(close.reach!).toFixed(1)} picks off).`,
              twin && `${manager(twin.id).name} and ${manager(twin.twin!.id).name} draft most alike, ${twin.twin!.sim}% match.`,
            ]}
          />
        );
      })()}
    </>
  );
}
