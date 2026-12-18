import { hotHand, HOT_PLAYER_SHARE, HOT_TEAM, MIN_STARTS, SHUFFLES, STREAK, type Test } from "@/lib/gamelab";
import { Chip, PageTitle, Plain, Scroll, Section, Takeaway } from "@/components/ui";
import { manager } from "@/lib/league";
import { f2, pct, signed } from "@/lib/format";

export const metadata = { title: "Hot hand test" };

/** Plain-English verdict from how often shuffled seasons matched or beat the real effect. */
function verdict(chance: number) {
  if (chance < 0.05) return { text: "Real momentum. Shuffled seasons almost never did this well.", tone: "text-win" };
  if (chance > 0.95) return { text: "The opposite of a hot hand. Shuffled seasons nearly always did better.", tone: "text-loss" };
  if (chance < 0.2) return { text: "A hint of momentum, but chance does this often enough that it is not proof.", tone: "text-bulb" };
  return { text: "No hot hand. Random week order does this just as easily.", tone: "text-fog" };
}

function TestCard({ title, t, unit, line }: { title: string; t: Test; unit: string; line: string }) {
  const v = verdict(t.chance);
  return (
    <div className="rounded-md border border-chalk/10 bg-pitch/60 p-5">
      <h3 className="display text-2xl">{title}</h3>
      <p className="mt-2 text-fog">{line}</p>
      <dl className="mt-4 grid grid-cols-3 gap-3 text-center">
        <div>
          <dt className="text-xs text-fog">Real seasons</dt>
          <dd className="num text-2xl font-bold">{signed(t.observed, unit === "%" ? 3 : 1)}</dd>
        </div>
        <div>
          <dt className="text-xs text-fog">Shuffled seasons</dt>
          <dd className="num text-2xl font-bold text-fog">{signed(t.shuffled, unit === "%" ? 3 : 1)}</dd>
        </div>
        <div>
          <dt className="text-xs text-fog">Chance did as well</dt>
          <dd className="num text-2xl font-bold">{pct(t.chance)}</dd>
        </div>
      </dl>
      <p className={`mt-4 font-semibold ${v.tone}`}>{v.text}</p>
      <p className="mt-1 text-sm text-fog">Measured on {t.n.toLocaleString()} cases.</p>
    </div>
  );
}

export default function HotHand() {
  const h = hotHand();
  const { team, streak, player } = h.tests;
  return (
    <>
      <PageTitle title="Hot hand test" sub="Does a big week make another one more likely?" />
      <Plain>
        <p>
          Each test is run on the real seasons, then on {SHUFFLES.toLocaleString()} copies where each team&apos;s (or player&apos;s) weeks are
          shuffled. Shuffling keeps every score but removes any momentum. <strong>Chance did as well</strong> is how often a shuffled season matched
          the real result: a small number means real momentum.
        </p>
        <ul className="list-disc space-y-1 pl-5">
          <li>Teams: a hot week is {HOT_TEAM}+ points above the team&apos;s season average. We check the next week.</li>
          <li>Streaks: wins above expected after {STREAK} straight wins, so a good team winning a lot does not count.</li>
          <li>Players: QB, RB, WR and TE with {MIN_STARTS}+ starts. A hot start is one of his best {Math.round(HOT_PLAYER_SHARE * 100)}%.</li>
        </ul>
      </Plain>

      <div className="mt-8 grid gap-4 lg:grid-cols-3">
        <TestCard
          title="Hot teams"
          t={team}
          unit="pts"
          line={`Points against their own average in the week after a ${HOT_TEAM}-point hot week.`}
        />
        <TestCard
          title="Win streaks"
          t={streak}
          unit="%"
          line={`Wins above expected per game after ${STREAK} straight wins. 0.050 would mean 5 extra wins per 100 games.`}
        />
        <TestCard title="Hot players" t={player} unit="pts" line="Points against his own average in the start after one of his best weeks." />
      </div>

      <Section title="Week-to-week correlation">
        <p className="max-w-[68ch] text-fog">
          A wider version of the team test: the correlation between each week&apos;s score above or below average and the next week&apos;s, across
          every team-season. The real seasons come out at <span className="num font-semibold text-chalk">{f2(h.correlation.observed)}</span> and the
          shuffled ones average <span className="num font-semibold text-chalk">{f2(h.correlation.shuffled)}</span>. Chance matched or beat the real
          number {pct(h.correlation.chance)} of the time. {verdict(h.correlation.chance).text}
        </p>
      </Section>

      <Section
        title="Streaky and steady managers"
        note={
          <p className="mt-2 max-w-[68ch] text-fog">
            Each manager&apos;s own week-to-week correlation, all of their team-seasons pooled (at least two seasons). Positive means their good and bad
            weeks came in runs, negative means they bounced back and forth. With about 14 weeks a season these are noisy, so read them as flavor, not
            proof.
          </p>
        }
      >
        <Scroll>
          <table className="tbl">
            <thead>
              <tr>
                <th>Manager</th>
                <th className="r">Seasons</th>
                <th className="r">Correlation</th>
                <th className="r">Hot weeks</th>
                <th className="r">Next week vs average</th>
              </tr>
            </thead>
            <tbody>
              {h.managers.map((m) => (
                <tr key={m.ownerId}>
                  <td>
                    <Chip id={m.ownerId} />
                  </td>
                  <td className="r num">{m.seasons}</td>
                  <td className="r num font-semibold">{f2(m.corr)}</td>
                  <td className="r num">{m.hotWeeks}</td>
                  <td className="r num">{m.hotWeeks ? signed(m.after) : ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Scroll>
      </Section>
      {(() => {
        const real = [team, streak, player].filter((t) => t.chance < 0.05).length;
        const top = h.managers[0];
        const bottom = h.managers.at(-1);
        return (
          <Takeaway
            points={[
              real === 0
                ? "None of the three tests found a hot hand. A big week does not make the next one more likely, so do not chase last week's points."
                : `${real} of 3 tests found real momentum, so a hot week may carry over a little.`,
              top && bottom && top.ownerId !== bottom.ownerId && `${manager(top.ownerId).name} has the streakiest scoring and ${manager(bottom.ownerId).name} bounces back and forth the most, but with about 14 games a season that is mostly noise.`,
            ]}
          />
        );
      })()}
    </>
  );
}
