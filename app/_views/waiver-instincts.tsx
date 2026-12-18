import { waiverInstincts } from "@/lib/moves";
import { getModel } from "@/lib/league";
import { playerIndex } from "@/lib/lists";
import { f1, pct, signed } from "@/lib/format";
import { Chip, NameLink, Plain, PageTitle, PlayerLink, Scroll, Section } from "@/components/ui";

export const metadata = { title: "Waiver instincts" };

export default function WaiverInstincts() {
  const w = waiverInstincts();
  // Player pages only exist for players who were on a league roster at some point.
  const hasPage = new Set([...playerIndex().values()].filter((p) => p.weeksRostered > 0).map((p) => p.pid));
  const lastWeek = getModel().current.latestWeek;
  return (
    <>
      <PageTitle title="Waiver instincts" sub="Who spots breakouts early, and who shows up late." />
      <Plain>
        <p>
          For every QB, RB, WR and TE added from waivers or free agency, we compare his points a week in the up to 4 weeks <strong>before</strong>{" "}
          the pickup with the up to 4 weeks <strong>after</strong>, while he stayed on that manager&apos;s roster. The change is the{" "}
          <strong>lift</strong>. The &quot;before&quot; number only exists for weeks when someone in the league had him on a roster, so many
          pickups have no lift. For 2026 we also have NFL stats for every player, so 2026 pickups get a before number even for weeks nobody had him.
          Weeks at 0 points (byes, inactive) are skipped.
        </p>
        <p>
          The <strong>early bird</strong> ranking sorts managers by average lift. A <strong>good grab</strong> is a pickup who averaged 8 or more
          points a week over at least 2 weeks afterward. Managers with fewer than 5 pickups that have a lift are listed last as small sample.
        </p>
      </Plain>

      <Section title="Early bird ranking">
        <Scroll>
          <table className="tbl">
            <thead>
              <tr>
                <th>Manager</th>
                <th className="r">Pickups</th>
                <th className="r">With a before</th>
                <th className="r">Before</th>
                <th className="r">After</th>
                <th className="r">Lift</th>
                <th className="r">Good grabs</th>
              </tr>
            </thead>
            <tbody>
              {w.managers.map((m) => (
                <tr key={m.ownerId}>
                  <td>
                    <Chip id={m.ownerId} />
                    {m.small && <span className="ml-2 text-xs text-fog">small sample</span>}
                  </td>
                  <td className="r num">{m.pickups}</td>
                  <td className="r num">{m.known}</td>
                  <td className="r num">{m.known ? f1(m.avgBefore) : "-"}</td>
                  <td className="r num">{m.known ? f1(m.avgAfter) : "-"}</td>
                  <td className={`r num font-semibold ${m.avgLift > 0 ? "text-win" : "text-loss"}`}>{m.known ? signed(m.avgLift) : "-"}</td>
                  <td className="r num">
                    {m.good} ({pct(m.goodRate)})
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Scroll>
      </Section>

      <Section title="Best timed pickups">
        <Scroll>
          <table className="tbl">
            <thead>
              <tr>
                <th>Player</th>
                <th>Manager</th>
                <th>When</th>
                <th className="r">Before</th>
                <th className="r">After</th>
                <th className="r">Lift</th>
              </tr>
            </thead>
            <tbody>
              {w.timed.map((c, i) => (
                <tr key={i}>
                  <td>
                    <PlayerLink pid={c.pid} name={c.name} pos={c.pos} />
                  </td>
                  <td>
                    <NameLink id={c.ownerId} />
                  </td>
                  <td className="num text-fog">
                    {c.season} wk {c.week}
                  </td>
                  <td className="r num">{c.beforePpg !== null ? f1(c.beforePpg) : "-"}</td>
                  <td className="r num">{c.afterPpg !== null ? f1(c.afterPpg) : "-"}</td>
                  <td className="r num font-semibold text-win">{c.lift !== null ? signed(c.lift) : "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Scroll>
      </Section>

      <Section title={`Late to the party (${w.missedSeason || "current season"})`}>
        <Plain>
          <p>
            Only the current season has weekly points for players nobody owned, so this is the one view that can count weeks a pickup scored 8 or
            more points (14 for a QB) while sitting unrostered before his manager grabbed him.
          </p>
        </Plain>
        <Scroll>
          <table className="tbl">
            <thead>
              <tr>
                <th>Player</th>
                <th>Manager</th>
                <th className="r">Picked up</th>
                <th className="r">Scoring weeks missed</th>
                <th className="r">Points missed</th>
              </tr>
            </thead>
            <tbody>
              {w.late.map((c, i) => (
                <tr key={i}>
                  <td>
                    <PlayerLink pid={c.pid} name={c.name} pos={c.pos} />
                  </td>
                  <td>
                    <NameLink id={c.ownerId} />
                  </td>
                  <td className="r num">week {c.week}</td>
                  <td className="r num">{c.missedWeeks}</td>
                  <td className="r num text-loss">{f1(c.missedPts)}</td>
                </tr>
              ))}
              {!w.late.length && (
                <tr>
                  <td colSpan={5} className="text-fog">
                    No late pickups found yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </Scroll>
      </Section>

      <Section title="Biggest missed pickups">
        <Plain>
          <p>
            Players who scored 8 or more points (14 for a QB) in at least 2 weeks while no team in the league had them, before anyone grabbed
            them, through week {w.missedThrough} of {w.missedSeason}. &quot;Still free&quot; means nobody has taken him yet.
          </p>
        </Plain>
        <Scroll>
          <table className="tbl">
            <thead>
              <tr>
                <th>Player</th>
                <th className="r">Scoring weeks</th>
                <th className="r">Points</th>
                <th className="r">Best week</th>
                <th>Grabbed by</th>
              </tr>
            </thead>
            <tbody>
              {w.missed.map((m) => (
                <tr key={m.pid}>
                  <td>
                    {hasPage.has(m.pid) ? (
                      <PlayerLink pid={m.pid} name={m.name} pos={m.pos} />
                    ) : (
                      <span className="font-semibold">
                        {m.name} <span className="font-normal text-fog">{m.pos}</span>
                      </span>
                    )}
                  </td>
                  <td className="r num">{m.weeks}</td>
                  <td className="r num font-semibold">{f1(m.pts)}</td>
                  <td className="r num">{f1(m.best)}</td>
                  <td>{m.grabbedBy ? <><NameLink id={m.grabbedBy} /> <span className="num text-fog">wk {m.grabbedWeek}</span></> : <span className="text-fog">Unclaimed through week {lastWeek}</span>}</td>
                </tr>
              ))}
              {!w.missed.length && (
                <tr>
                  <td colSpan={5} className="text-fog">
                    NFL data has not been loaded yet. Run npm run fetch-nfl.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </Scroll>
      </Section>
    </>
  );
}
