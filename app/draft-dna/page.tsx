import { BANDS, DNA_POS, draftDna } from "@/lib/identity";
import { Chip, NameLink, Plain, PageTitle, Section } from "@/components/ui";

export const metadata = { title: "Draft DNA" };

const f = (n: number | null) => (n == null ? "never" : `round ${n.toFixed(1)}`);

export default function DraftDna() {
  const rows = draftDna();
  return (
    <>
      <PageTitle title="Draft DNA" sub="What each manager takes, and when." />
      <Plain>
        <p>
          Draft DNA is the mix of positions a manager picks in each stretch of the draft, across every season. Draft twin is the other manager whose
          mix is closest. The match compares each fingerprint to the league average, so a high percent means the two lean away from the pack in the
          same way.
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
    </>
  );
}
