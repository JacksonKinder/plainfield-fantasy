import { milestones } from "@/lib/lists";
import { Chip, Plain, PageTitle, Scroll, Section, Takeaway } from "@/components/ui";
import { manager } from "@/lib/league";

export const metadata = { title: "Milestones and record watch" };

export default function Milestones() {
  const m = milestones();
  return (
    <>
      <PageTitle title="Milestones and record watch" sub="Who is about to hit a round number, and who is chasing a record." />
      <Plain>
        <p>How far each current manager is from their next win milestone (every 25 career wins, median-game wins included) and points milestone (every 2,500 career points).</p>
      </Plain>
      <Scroll>
        <table className="tbl">
          <thead>
            <tr>
              <th>Manager</th>
              <th className="r">Career wins</th>
              <th className="r">Next milestone</th>
              <th className="r">Wins away</th>
              <th className="r">Career points</th>
              <th className="r">Next milestone</th>
              <th className="r">Points away</th>
            </tr>
          </thead>
          <tbody>
            {m.rows.map((r) => (
              <tr key={r.id}>
                <td>
                  <Chip id={r.id} />
                </td>
                <td className="r num">{r.wins}</td>
                <td className="r num text-fog">{r.nextWin}</td>
                <td className={`r num font-semibold ${r.winsAway <= 3 ? "text-bulb" : ""}`}>{r.winsAway}</td>
                <td className="r num">{r.pf.toLocaleString()}</td>
                <td className="r num text-fog">{r.nextPts.toLocaleString()}</td>
                <td className="r num font-semibold">{r.ptsAway.toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Scroll>

      <Section title="Record watch">
        <ul className="space-y-2">
          {m.watch.map((w) => (
            <li key={w.label} className="rounded-md border border-chalk/10 bg-pitch/60 px-4 py-3">
              <p className="font-semibold text-bulb">{w.label}</p>
              <p>
                Current leader: <Chip id={w.holder} /> <span className="num text-fog">({w.value})</span>
              </p>
            </li>
          ))}
        </ul>
        <Plain>
          <p>Record watch compares this season&apos;s leaders to the all-time best from finished seasons.</p>
        </Plain>
      </Section>
      {m.rows.length > 0 && (() => {
        const nextWin = m.rows[0];
        const nextPts = [...m.rows].sort((a, b) => a.ptsAway - b.ptsAway)[0];
        return (
          <Takeaway
            points={[
              `${manager(nextWin.id).name} is closest to a win milestone: ${nextWin.winsAway} ${nextWin.winsAway === 1 ? "win" : "wins"} from ${nextWin.nextWin}.`,
              `${manager(nextPts.id).name} is closest to a points milestone: ${nextPts.ptsAway.toLocaleString()} points from ${nextPts.nextPts.toLocaleString()}.`,
            ]}
          />
        );
      })()}
    </>
  );
}
