import { pickups, pLabel } from "@/lib/analytics";
import { f1 } from "@/lib/format";
import { Chip, Plain, PageTitle, Scroll, Section, Takeaway } from "@/components/ui";
import { manager } from "@/lib/league";

export const metadata = { title: "Waiver wire value" };

export default function Waivers() {
  const w = pickups();
  return (
    <>
      <PageTitle title="Waiver wire value" sub="Which pickups helped, and who finds them." />
      <Plain>
        <p>
          We follow every free-agent or waiver add and total the points he scored <strong>while in that manager&apos;s starting lineup</strong>,
          from the pickup until he was dropped or the season ended. Bench points do not count.
        </p>
      </Plain>

      <Section title="Best pickups of all time">
        <Scroll>
          <table className="tbl">
            <thead>
              <tr>
                <th>#</th>
                <th>Player</th>
                <th>Picked up by</th>
                <th>When</th>
                <th className="r">Points as a starter</th>
                <th className="r">Starts</th>
              </tr>
            </thead>
            <tbody>
              {w.best.map((p, i) => (
                <tr key={i}>
                  <td className="num text-fog">{i + 1}</td>
                  <td className="font-semibold">{pLabel(p.pid)}</td>
                  <td>
                    <Chip id={p.ownerId} />
                  </td>
                  <td className="num text-fog">
                    {p.season} week {p.week} ({p.kind})
                  </td>
                  <td className="r num font-semibold">{f1(p.started)}</td>
                  <td className="r num">{p.weeksStarted}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Scroll>
      </Section>

      <Section title="Waiver wizards">
        <Scroll>
          <table className="tbl">
            <thead>
              <tr>
                <th>#</th>
                <th>Manager</th>
                <th className="r">Pickups</th>
                <th className="r">Points as starters</th>
                <th className="r">Starts</th>
                <th className="r">Points per pickup</th>
              </tr>
            </thead>
            <tbody>
              {w.leaders.map((b, i) => (
                <tr key={b.ownerId}>
                  <td className="num text-fog">{i + 1}</td>
                  <td>
                    <Chip id={b.ownerId} />
                  </td>
                  <td className="r num">{b.adds}</td>
                  <td className="r num font-semibold">{f1(b.started)}</td>
                  <td className="r num">{b.weeks}</td>
                  <td className="r num">{f1(b.started / Math.max(1, b.adds))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Scroll>
        <Plain>
          <p>
            Points per pickup shows who finds the most value per move. Most pickups never start, so a low number is normal. Based on{" "}
            {w.count.toLocaleString()} adds since 2022.
          </p>
        </Plain>
      </Section>
      {w.leaders.length > 1 && (() => {
        const perMove = [...w.leaders].filter((b) => b.adds >= 20).sort((a, b) => b.started / b.adds - a.started / a.adds)[0];
        const most = [...w.leaders].sort((a, b) => b.adds - a.adds)[0];
        return (
          <Takeaway
            points={[
              `${manager(w.leaders[0].ownerId).name} has got the most starting points from pickups (${f1(w.leaders[0].started)}).`,
              perMove && `${manager(perMove.ownerId).name} gets the most per move, ${f1(perMove.started / perMove.adds)} points per pickup (20+ pickups).`,
              `${manager(most.ownerId).name} makes the most moves (${most.adds}), but more moves do not always mean more value.`,
            ]}
          />
        );
      })()}
    </>
  );
}
