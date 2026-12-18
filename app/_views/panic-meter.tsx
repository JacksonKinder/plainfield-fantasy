import { panicMeter } from "@/lib/moves";
import { f1, pct } from "@/lib/format";
import { Chip, NameLink, Plain, PageTitle, PlayerLink, Scroll, Section, Takeaway } from "@/components/ui";
import { manager } from "@/lib/league";

export const metadata = { title: "Panic meter" };

export default function PanicMeter() {
  const p = panicMeter();
  return (
    <>
      <PageTitle title="Panic meter" sub="Who drops players right before they pop, and who holds on too long." />
      <Plain>
        <p>
          A <strong>regretted drop</strong> is a QB, RB, WR or TE dropped who then scored 70+ (QB) or 40+ (others) points in the next 4 weeks.{" "}
          <strong>Held too long</strong> is starting the same player 3+ weeks in a row while he scored 5 or fewer each week (8 for a QB). Panic
          score is 2 for each regretted drop plus 1 for each long hold.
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
      {p.managers.length > 0 && (() => {
        const top = p.managers[0];
        const mostLeft = [...p.managers].sort((a, b) => b.pointsLeft - a.pointsLeft)[0];
        const rated = [...p.managers].filter((m) => m.drops >= 10).sort((a, b) => b.regretRate - a.regretRate)[0];
        const d = p.hallDrops[0];
        return (
          <Takeaway
            points={[
              `${manager(top.ownerId).name} has the highest panic score (${top.score}): ${top.regrets} regretted drops and ${top.streaks} players held too long.`,
              mostLeft.pointsLeft > 0 && `${manager(mostLeft.ownerId).name} gave up the most points by dropping players who then broke out (${f1(mostLeft.pointsLeft)}).`,
              rated && `${manager(rated.ownerId).name} regrets the biggest share of their drops, ${pct(rated.regretRate)} (10+ drops).`,
              d && `The worst drop: ${d.name}, dropped by ${manager(d.ownerId).name} in ${d.season} week ${d.week}, then scored ${f1(d.next4)} in 4 weeks.`,
            ]}
          />
        );
      })()}
    </>
  );
}
