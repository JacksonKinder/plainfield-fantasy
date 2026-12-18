import { manager } from "@/lib/league";
import { droughts, soClose } from "@/lib/narrative";
import { f2, rec } from "@/lib/format";
import { Chip, NameLink, Plain, PageTitle, Scroll, Section, Takeaway } from "@/components/ui";

export const metadata = { title: "Dynasties and droughts" };

const yrs = (n: number) => `${n} ${n === 1 ? "season" : "seasons"}`;

export default function Droughts() {
  const { rows, runs } = droughts();
  const close = soClose();
  return (
    <>
      <PageTitle title="Dynasties and droughts" sub="How long each manager has been waiting." />
      <Plain>
        <p>
          A drought is the number of finished seasons since a title, a playoff trip or a playoff win. If it never happened, it counts from the
          manager&apos;s first season. A season counts once its result is settled.
        </p>
      </Plain>

      <Section title="The waiting room">
        <Scroll>
          <table className="tbl">
            <thead>
              <tr>
                <th>Manager</th>
                <th className="r">Seasons</th>
                <th className="r">Last title</th>
                <th className="r">Title drought</th>
                <th className="r">Last playoffs</th>
                <th className="r">Playoff drought</th>
                <th className="r">Last playoff win</th>
                <th className="r">Win drought</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.ownerId} className={r.active ? "" : "opacity-60"}>
                  <td>
                    <Chip id={r.ownerId} />
                  </td>
                  <td className="r num">{r.seasons}</td>
                  <td className="r num">{r.lastTitle ?? "never"}</td>
                  <td className={`r num ${r.titleDrought >= 3 ? "text-loss" : ""}`}>{r.titleDrought}</td>
                  <td className="r num">{r.lastPlayoffs ?? "never"}</td>
                  <td className={`r num ${r.playoffDrought >= 2 ? "text-loss" : ""}`}>{r.playoffDrought}</td>
                  <td className="r num">{r.lastWin ?? "never"}</td>
                  <td className="r num">{r.winDrought}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Scroll>
        <p className="mt-2 text-sm text-fog">Faded rows are managers no longer in the league.</p>
      </Section>

      <Section title="Longest droughts ever">
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {runs.slice(0, 8).map((r) => (
            <li key={r.ownerId + r.metric + r.from} className="rounded-md border border-chalk/10 bg-pitch/60 p-4">
              <p className="font-semibold">
                <NameLink id={r.ownerId} />
              </p>
              <p className="mt-1">
                {yrs(r.length)} without {r.metric === "title" ? "a title" : "a playoff trip"}
                <span className="num text-fog"> ({r.from === r.to ? r.from : `${r.from} to ${r.to}`})</span>
              </p>
              <p className="text-sm text-fog">{r.endedIn ? `Ended in ${r.endedIn}.` : "Still going."}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="So close">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div>
            <h3 className="mb-2 font-semibold text-bulb">Lost the final</h3>
            <ul className="space-y-2">
              {close.finals.map((f) => (
                <li key={f.year} className="rounded-md border border-chalk/10 bg-pitch/60 px-4 py-3 text-sm">
                  <span className="num font-semibold">{f.year}</span> <NameLink id={f.loser} /> lost to <NameLink id={f.winner} />{" "}
                  <span className="num text-fog">
                    {f2(f.lPts)} to {f2(f.wPts)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="mb-2 font-semibold text-bulb">Semifinal heartbreak (under 10 points)</h3>
            {close.semis.length ? (
              <ul className="space-y-2">
                {close.semis.map((f) => (
                  <li key={f.year + f.loser} className="rounded-md border border-chalk/10 bg-pitch/60 px-4 py-3 text-sm">
                    <span className="num font-semibold">{f.year}</span> <NameLink id={f.loser} /> fell to <NameLink id={f.winner} /> by{" "}
                    <span className="num">{f2(f.wPts - f.lPts)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-fog">No semifinal has been decided by under 10 points yet.</p>
            )}
          </div>
          <div>
            <h3 className="mb-2 font-semibold text-bulb">Best regular season, no title</h3>
            <ul className="space-y-2">
              {close.topSeeds.map((t) => (
                <li key={t.year} className="rounded-md border border-chalk/10 bg-pitch/60 px-4 py-3 text-sm">
                  <span className="num font-semibold">{t.year}</span> <span style={{ color: manager(t.id).color }} className="font-semibold">{manager(t.id).name}</span>{" "}
                  went <span className="num">{rec(t.w, t.l, t.t)}</span> as the top seed and finished{" "}
                  <span className="num">{t.finish ? `#${t.finish}` : "outside the top places"}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Section>
      {(() => {
        const act = rows.filter((r) => r.active);
        const wait = [...act].sort((a, b) => b.titleDrought - a.titleDrought)[0];
        const never = act.filter((r) => r.lastTitle == null).length;
        const longest = [...runs].filter((r) => r.metric === "title").sort((a, b) => b.length - a.length)[0];
        return (
          <Takeaway
            points={[
              wait && `${manager(wait.ownerId).name} has waited the longest for a title among current managers: ${yrs(wait.titleDrought)}${wait.lastTitle == null ? " and counting, with no title yet" : ` since ${wait.lastTitle}`}.`,
              `${never} of ${act.length} current managers have never won a title.`,
              longest && `The longest title drought on record is ${yrs(longest.length)}, by ${manager(longest.ownerId).name}.`,
            ]}
          />
        );
      })()}
    </>
  );
}
