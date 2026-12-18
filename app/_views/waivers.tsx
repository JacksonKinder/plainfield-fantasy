import { pickups, pLabel } from "@/lib/analytics";
import { f1 } from "@/lib/format";
import { Chip, Plain, PageTitle, Scroll, Section } from "@/components/ui";

export const metadata = { title: "Waiver wire value" };

export default function Waivers() {
  const w = pickups();
  return (
    <>
      <PageTitle title="Waiver wire value" sub="Which pickups actually helped, and who is best at finding them?" />
      <Plain>
        <p>
          Every time a manager adds a free player from the waiver wire, we follow that player. We add up the points he scored{" "}
          <strong>while he was in that manager&apos;s starting lineup</strong>, from the week of the pickup until he was dropped or the season
          ended. A big number means the pickup became a real weekly starter. Bench points are not counted because they did not help win games.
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
            Points as starters is the total from all of a manager&apos;s pickups. Points per pickup shows who finds the most value per move. Many
            pickups never start, so a low number is normal. Based on {w.count.toLocaleString()} completed waiver and free-agent adds since 2022.
          </p>
        </Plain>
      </Section>
    </>
  );
}
