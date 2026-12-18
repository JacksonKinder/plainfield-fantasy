import { hallOfShame } from "@/lib/stories";
import { f1, f2, pct, signed } from "@/lib/format";
import { Chip, Plain, PageTitle, Scroll, Section, Takeaway } from "@/components/ui";
import { manager } from "@/lib/league";

export const metadata = { title: "Hall of shame" };

export default function Shame() {
  const h = hallOfShame();
  return (
    <>
      <PageTitle title="Hall of shame" sub="The moments everyone would like to forget." />
      <Plain>
        <p>The worst scores, lineup mistakes, trades, draft busts and unluckiest seasons, all from real results. It is for laughs: everyone here is on a leaderboard somewhere else.</p>
      </Plain>

      <Section title="Lowest scores ever">
        <Scroll>
          <table className="tbl">
            <tbody>
              {h.lowest.map((l, i) => (
                <tr key={i}>
                  <td className="num text-fog">{i + 1}</td>
                  <td>
                    <Chip id={l.ownerId} />
                  </td>
                  <td className="r num font-semibold text-loss">{f2(l.points)}</td>
                  <td className="num text-fog">
                    {l.season}, week {l.week}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Scroll>
      </Section>

      <Section title="Worst lineup decisions">
        <ul className="space-y-3">
          {h.blunders.map((w, i) => (
            <li key={i} className="rounded-md border border-chalk/10 bg-pitch/60 p-4">
              <p className="flex flex-wrap items-center gap-2 font-semibold">
                <Chip id={w.ownerId} />
                <span className="text-fog">
                  {w.season} week {w.week}
                </span>
                <span className="rounded bg-loss/20 px-2 py-0.5 text-sm text-loss">−{f1(w.gap)} points</span>
              </p>
              <p className="mt-1 text-sm text-win">Should have started: {w.benchedStars.join(", ")}</p>
              <p className="text-sm text-loss">Started instead: {w.startedDuds.join(", ")}</p>
            </li>
          ))}
        </ul>
        <Plain>
          <p>The gap is the points between the lineup the manager set and the best lineup their roster could have produced that week.</p>
        </Plain>
      </Section>

      <Section title="Worst trades">
        <Scroll>
          <table className="tbl">
            <thead>
              <tr>
                <th>Manager</th>
                <th>When</th>
                <th>Got</th>
                <th>Gave</th>
                <th className="r">Net points</th>
              </tr>
            </thead>
            <tbody>
              {h.worstTrades.map((t, i) => (
                <tr key={i}>
                  <td>
                    <Chip id={t.ownerId} />
                  </td>
                  <td className="num text-fog">
                    {t.season} week {t.week}
                  </td>
                  <td className="!whitespace-normal max-w-[22ch]">{t.gets.join(", ") || "-"}</td>
                  <td className="!whitespace-normal max-w-[22ch]">{t.gives.join(", ") || "-"}</td>
                  <td className="r num font-semibold text-loss">{signed(t.net)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Scroll>
      </Section>

      <Section title="Biggest draft busts">
        <Scroll>
          <table className="tbl">
            <tbody>
              {h.busts.map((p, i) => (
                <tr key={i}>
                  <td className="num text-fog">
                    {p.season} #{p.pick}
                  </td>
                  <td className="font-semibold">
                    {p.name} <span className="text-fog">{p.pos}</span>
                  </td>
                  <td>
                    <Chip id={p.ownerId} />
                  </td>
                  <td className="r num text-fog">{f1(p.pts)} pts</td>
                  <td className="r num font-semibold text-loss">{signed(p.value)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Scroll>
      </Section>

      <div className="grid gap-x-10 lg:grid-cols-2">
        <Section title="Unluckiest seasons">
          <ul>
            {h.unlucky.map((t) => (
              <li key={`${t.season}${t.rosterId}`} className="flex items-center justify-between border-b border-chalk/10 py-2">
                <span>
                  <Chip id={t.ownerId} /> <span className="text-fog">{t.season}</span>
                </span>
                <span className="num text-loss">{signed(t.luck)} wins</span>
              </li>
            ))}
          </ul>
        </Section>
        <Section title="Fewest points in a season">
          <ul>
            {h.fewest.map((t) => (
              <li key={`${t.season}${t.rosterId}`} className="flex items-center justify-between border-b border-chalk/10 py-2">
                <span>
                  <Chip id={t.ownerId} /> <span className="text-fog">{t.season}</span>
                </span>
                <span className="num text-loss">{f1(t.pf)}</span>
              </li>
            ))}
          </ul>
        </Section>
        <Section title="Sloppiest lineups">
          <ul>
            {h.sloppy.map((t) => (
              <li key={`${t.season}${t.ownerId}`} className="flex items-center justify-between border-b border-chalk/10 py-2">
                <span>
                  <Chip id={t.ownerId} /> <span className="text-fog">{t.season}</span>
                </span>
                <span className="num text-loss">{pct(t.efficiency)}</span>
              </li>
            ))}
          </ul>
        </Section>
        <Section title="Longest losing streaks">
          <ul>
            {h.losing.map((s, i) => (
              <li key={i} className="flex items-center justify-between border-b border-chalk/10 py-2">
                <Chip id={s.ownerId} />
                <span className="num text-loss">{s.length} games</span>
              </li>
            ))}
          </ul>
        </Section>
      </div>
      {(() => {
        const tally = new Map<string, number>();
        for (const id of [...h.lowest.map((x) => x.ownerId), ...h.blunders.map((x) => x.ownerId), ...h.losing.map((x) => x.ownerId)]) tally.set(id, (tally.get(id) ?? 0) + 1);
        const worst = [...tally].sort((a, b) => b[1] - a[1])[0];
        const low = h.lowest[0];
        const blunder = h.blunders[0];
        const streak = h.losing[0];
        return (
          <Takeaway
            points={[
              low && `The lowest score ever was ${manager(low.ownerId).name}'s ${f2(low.points)} in ${low.season} week ${low.week}.`,
              blunder && `The worst lineup call cost ${manager(blunder.ownerId).name} ${f1(blunder.gap)} points in ${blunder.season} week ${blunder.week}.`,
              streak && `The longest losing streak is ${streak.length} games, by ${manager(streak.ownerId).name}.`,
              worst && worst[1] > 1 && `${manager(worst[0]).name} appears on these lists the most (${worst[1]} times), which says as much about being around a long time as playing badly.`,
            ]}
          />
        );
      })()}
    </>
  );
}
