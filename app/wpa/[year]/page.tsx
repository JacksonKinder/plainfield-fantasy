import { getModel, manager, season } from "@/lib/league";
import { playerInfo } from "@/lib/analytics";
import { WPA_ORDERS, wpaSeason, type WpaLine, type WpaSide } from "@/lib/models";
import { f1, pct, signed } from "@/lib/format";
import { NameLink, PageTitle, Plain, PlayerLink, Scroll, Section, Takeaway, YearTabs } from "@/components/ui";

export const dynamicParams = false;
export function generateStaticParams() {
  return getModel().seasons.map((s) => ({ year: String(s.year) }));
}

export async function generateMetadata({ params }: { params: Promise<{ year: string }> }) {
  const { year } = await params;
  return { title: `${year} win probability added` };
}

const wp = (x: number) => `${signed(x * 100)}%`;
const tone = (x: number) => (x >= 0.005 ? "text-win" : x <= -0.005 ? "text-loss" : "");
const when = (week: number, label: string | null) => (label ? `Week ${week}, ${label}` : `Week ${week}`);

function Player({ pid }: { pid: string }) {
  const p = playerInfo(pid);
  return <PlayerLink pid={pid} name={p.name} pos={p.pos} />;
}

function Lines({ lines }: { lines: WpaLine[] }) {
  return (
    <Scroll>
      <table className="tbl">
        <thead>
          <tr>
            <th>Player</th>
            <th>Manager</th>
            <th>Game</th>
            <th className="r">Points</th>
            <th className="r">Expected</th>
            <th className="r">WPA</th>
          </tr>
        </thead>
        <tbody>
          {lines.map((l) => (
            <tr key={`${l.pid}-${l.week}`}>
              <td>
                <Player pid={l.pid} />
              </td>
              <td>
                <NameLink id={l.ownerId} />
              </td>
              <td className="text-fog">
                {when(l.week, l.label)} vs <NameLink id={l.oppId} />
              </td>
              <td className="r num">{f1(l.points)}</td>
              <td className="r num text-fog">{f1(l.mu)}</td>
              <td className={`r num font-semibold ${tone(l.wpa)}`}>{wp(l.wpa)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Scroll>
  );
}

function Lineup({ side }: { side: WpaSide }) {
  const total = side.starters.reduce((a, x) => a + x.wpa, 0);
  return (
    <div>
      <p className="mb-2">
        <NameLink id={side.ownerId} /> <span className="num text-fog">{f1(side.points)} points, {pct(side.pregame)} pregame</span>
      </p>
      <Scroll>
        <table className="tbl">
          <thead>
            <tr>
              <th>Slot</th>
              <th>Player</th>
              <th className="r">Points</th>
              <th className="r">Expected</th>
              <th className="r">WPA</th>
            </tr>
          </thead>
          <tbody>
            {side.starters.map((x) => (
              <tr key={x.pid}>
                <td className="text-fog">{x.slot}</td>
                <td>
                  <Player pid={x.pid} />
                </td>
                <td className="r num">{f1(x.points)}</td>
                <td className="r num text-fog">{f1(x.mu)}</td>
                <td className={`r num ${tone(x.wpa)}`}>{wp(x.wpa)}</td>
              </tr>
            ))}
            <tr>
              <td colSpan={4} className="font-semibold">
                Lineup total
              </td>
              <td className={`r num font-semibold ${tone(total)}`}>{wp(total)}</td>
            </tr>
          </tbody>
        </table>
      </Scroll>
    </div>
  );
}

export default async function WpaPage({ params }: { params: Promise<{ year: string }> }) {
  const year = Number((await params).year);
  const s = season(year);
  const w = wpaSeason(year);
  return (
    <>
      <PageTitle title={`${year} win probability added`} sub="Which starters swung games, not just who scored the most." />
      <YearTabs base="/wpa" years={getModel().seasons.map((x) => x.year)} active={year} />
      <Plain>
        <p>
          Picture each starter&apos;s score being revealed one at a time. Before any, each team has a <strong>pregame chance</strong> to win. Each
          reveal moves it. A starter&apos;s <strong>win probability added</strong> (WPA) is how far his own team&apos;s chance moved when his score came
          in, averaged over {WPA_ORDERS} seeded random reveal orders. +25% means he lifted the chance by 25 points.
        </p>
        <p>
          His <strong>expected</strong> score is his average on any league roster in earlier weeks (or his position&apos;s average when he has fewer
          than 2). Regular-season and title-bracket games count; consolation and placement games do not.
          {!s.complete && ` ${year} covers the ${w.games} games played so far.`}
        </p>
      </Plain>

      <Section title="Biggest single-game swings" note={<p className="mt-2 text-fog">The {w.best.length} starts that lifted their team&apos;s win chance the most.</p>}>
        <Lines lines={w.best} />
      </Section>

      <Section title="Biggest single-game sinks" note={<p className="mt-2 text-fog">The {w.worst.length} starts that cost their team the most win chance.</p>}>
        <Lines lines={w.worst} />
      </Section>

      <Section title="Season leaders" note={<p className="mt-2 text-fog">Total WPA across every league game a player started this season, top {w.leaders.length}.</p>}>
        <Scroll>
          <table className="tbl">
            <thead>
              <tr>
                <th>Player</th>
                <th>Started for</th>
                <th className="r">Starts</th>
                <th className="r">Points</th>
                <th className="r">WPA</th>
              </tr>
            </thead>
            <tbody>
              {w.leaders.map((t) => (
                <tr key={t.pid}>
                  <td>
                    <Player pid={t.pid} />
                  </td>
                  <td>
                    {t.owners.map((id, i) => (
                      <span key={id}>
                        {i > 0 && ", "}
                        <NameLink id={id} />
                      </span>
                    ))}
                  </td>
                  <td className="r num">{t.games}</td>
                  <td className="r num">{f1(t.points)}</td>
                  <td className={`r num font-semibold ${tone(t.wpa)}`}>{wp(t.wpa)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Scroll>
      </Section>

      <Section title="Each manager's MVP" note={<p className="mt-2 text-fog">The starter with the most total WPA for each team this season.</p>}>
        <Scroll>
          <table className="tbl">
            <thead>
              <tr>
                <th>Manager</th>
                <th>MVP</th>
                <th className="r">Starts</th>
                <th className="r">Points</th>
                <th className="r">WPA</th>
              </tr>
            </thead>
            <tbody>
              {w.mvps.map((m) => (
                <tr key={m.ownerId}>
                  <td>
                    <NameLink id={m.ownerId} />
                  </td>
                  <td>
                    <Player pid={m.pid} />
                  </td>
                  <td className="r num">{m.games}</td>
                  <td className="r num">{f1(m.points)}</td>
                  <td className={`r num font-semibold ${tone(m.wpa)}`}>{wp(m.wpa)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Scroll>
      </Section>

      <Section title="Playoff games" note={<p className="mt-2 text-fog">Both lineups, starter by starter. Open a game to see who swung it.</p>}>
        {w.playoffs.length ? (
          <div className="space-y-3">
            {w.playoffs.map((g) => {
              const [win, lose] = g.a.points >= g.b.points ? [g.a, g.b] : [g.b, g.a];
              return (
                <details key={`${g.week}-${g.a.rosterId}`} className="rounded-md border border-chalk/10 bg-pitch/60 px-4 py-3">
                  <summary className="cursor-pointer">
                    <span className="font-semibold">{when(g.week, g.label)}:</span> <NameLink id={win.ownerId} />{" "}
                    <span className="num">{f1(win.points)}</span>, <NameLink id={lose.ownerId} /> <span className="num">{f1(lose.points)}</span>{" "}
                    <span className="text-fog">(winner&apos;s pregame chance {pct(win.pregame)})</span>
                  </summary>
                  <div className="mt-3 grid gap-4 lg:grid-cols-2">
                    <Lineup side={win} />
                    <Lineup side={lose} />
                  </div>
                </details>
              );
            })}
          </div>
        ) : (
          <p className="text-fog">No {year} playoff games have been scored yet.</p>
        )}
      </Section>
      {w.best[0] && w.leaders[0] && (() => {
        const top = w.best[0];
        const low = w.worst[0];
        const lead = w.leaders[0];
        return (
          <Takeaway
            points={[
              `${playerInfo(lead.pid).name} added the most win chance over the season: ${f1(lead.wpa * 100)} points across ${lead.games} starts.`,
              `The biggest single swing was ${playerInfo(top.pid).name} for ${manager(top.ownerId).name} in ${when(top.week, top.label).toLowerCase()}: ${f1(top.points)} points, lifting the team's win chance by ${f1(top.wpa * 100)} points.`,
              low && `The biggest sink was ${playerInfo(low.pid).name} for ${manager(low.ownerId).name} in ${when(low.week, low.label).toLowerCase()}: ${f1(low.points)} points, costing ${f1(-low.wpa * 100)} points of win chance.`,
              "A big week from a player expected to do little moves the win chance more than the same score from a star.",
            ]}
          />
        );
      })()}
    </>
  );
}
