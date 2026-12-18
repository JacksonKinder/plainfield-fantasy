import { panicMeter } from "@/lib/moves";
import { f1, pct } from "@/lib/format";
import { Chip, NameLink, Plain, PageTitle, PlayerLink, Scroll, Section } from "@/components/ui";

export const metadata = { title: "Panic meter" };

export default function PanicMeter() {
  const p = panicMeter();
  return (
    <>
      <PageTitle title="Panic meter" sub="Who dumps players right before they pop, and who hangs on too long." />
      <Plain>
        <p>
          A <strong>regretted drop</strong> is a QB, RB, WR or TE a manager dropped who then scored big in the 4 weeks starting with the drop week:
          70 or more points for a QB, 40 or more for anyone else. We only see his points when some team rostered him, so the real number can only
          be higher. Drops without 4 full weeks of results are skipped.
        </p>
        <p>
          <strong>Held too long</strong> means a manager started the same player for 3 or more weeks in a row and he scored 5 points or fewer each
          week (8 or fewer for a QB).
        </p>
        <p>
          <strong>Panic score</strong> is 2 points for every regretted drop plus 1 point for every held-too-long streak. Higher means more panic.
          Managers who make more moves have more chances to score, so check the regret rate too.
        </p>
      </Plain>

      <Section title="Panic score">
        <Scroll>
          <table className="tbl">
            <thead>
              <tr>
                <th>Manager</th>
                <th className="r">Panic score</th>
                <th className="r">Drops</th>
                <th className="r">Regretted</th>
                <th className="r">Regret rate</th>
                <th className="r">Points left behind</th>
                <th className="r">Held too long</th>
              </tr>
            </thead>
            <tbody>
              {p.managers.map((m) => (
                <tr key={m.ownerId}>
                  <td>
                    <Chip id={m.ownerId} />
                  </td>
                  <td className="r num font-semibold text-bulb">{m.score}</td>
                  <td className="r num">{m.drops}</td>
                  <td className="r num">{m.regrets}</td>
                  <td className="r num">{m.drops ? pct(m.regretRate) : "-"}</td>
                  <td className="r num text-loss">{f1(m.pointsLeft)}</td>
                  <td className="r num">{m.streaks}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Scroll>
      </Section>

      <Section title="Hall of panic: drops">
        <ul className="space-y-3">
          {p.hallDrops.map((d, i) => (
            <li key={i} className="rounded-md border border-chalk/10 bg-pitch/60 p-4">
              <p>
                <NameLink id={d.ownerId} /> <span className="text-fog">dropped</span> <PlayerLink pid={d.pid} name={d.name} pos={d.pos} />{" "}
                <span className="text-fog">in {d.season} week {d.week}</span>
              </p>
              <p className="mt-1 text-sm text-fog">
                He then scored <span className="num text-loss">{f1(d.next4)}</span> points over the next 4 weeks.
              </p>
            </li>
          ))}
          {!p.hallDrops.length && <li className="text-fog">No regretted drops found.</li>}
        </ul>
      </Section>

      <Section title="Hall of panic: held too long">
        <ul className="space-y-3">
          {p.hallHeld.map((h, i) => (
            <li key={i} className="rounded-md border border-chalk/10 bg-pitch/60 p-4">
              <p>
                <NameLink id={h.ownerId} /> <span className="text-fog">started</span> <PlayerLink pid={h.pid} name={h.name} pos={h.pos} />{" "}
                <span className="text-fog">
                  for {h.weeks} straight weeks in {h.season} (weeks {h.from} to {h.to})
                </span>
              </p>
              <p className="mt-1 text-sm text-fog">
                Total: <span className="num text-loss">{f1(h.pts)}</span> points.
              </p>
            </li>
          ))}
          {!p.hallHeld.length && <li className="text-fog">No long cold streaks found.</li>}
        </ul>
      </Section>
    </>
  );
}
