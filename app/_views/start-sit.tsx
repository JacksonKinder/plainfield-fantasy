import { getModel } from "@/lib/league";
import { CLOSE_GAMES, CLOSE_GAP, startSit, type Decision } from "@/lib/value";
import { f1, pct } from "@/lib/format";
import { Chip, PageTitle, Plain, PlayerLink, Scroll, Section, YearTabs } from "@/components/ui";

export const dynamicParams = false;
export function generateStaticParams() {
  return getModel().seasons.map((s) => ({ year: String(s.year) }));
}

export async function generateMetadata({ params }: { params: Promise<{ year: string }> }) {
  const { year } = await params;
  return { title: `${year} start/sit hit rate` };
}

const slotName = (s: string) => (s === "FLEX" ? "flex" : s);

function Pair({ d, tone }: { d: Decision; tone: "win" | "loss" }) {
  const avg = (n: number | null) => (n == null ? "" : `, averaging ${f1(n)} before`);
  return (
    <li className="rounded-md border border-chalk/10 bg-pitch/60 p-4">
      <p className="flex flex-wrap items-center gap-2 font-semibold">
        <Chip id={d.ownerId} />
        <span className="text-fog">week {d.week}</span>
        <span className={`rounded px-2 py-0.5 text-sm ${tone === "win" ? "bg-win/20 text-win" : "bg-loss/20 text-loss"}`}>
          {tone === "win" ? "+" : "−"}
          {f1(Math.abs(d.gap))}
        </span>
      </p>
      <p className="mt-2 text-sm">
        <span className="text-fog">Started at {slotName(d.slot)}: </span>
        <PlayerLink pid={d.starter.pid} name={d.starter.name} pos={d.starter.pos} />{" "}
        <span className="num">
          {f1(d.starter.pts)}
          {avg(d.starter.avg)}
        </span>
      </p>
      <p className="text-sm">
        <span className="text-fog">Benched: </span>
        <PlayerLink pid={d.benched.pid} name={d.benched.name} pos={d.benched.pos} />{" "}
        <span className="num">
          {f1(d.benched.pts)}
          {avg(d.benched.avg)}
        </span>
      </p>
    </li>
  );
}

export default async function StartSitYear({ params }: { params: Promise<{ year: string }> }) {
  const year = Number((await params).year);
  const s = startSit(year);
  const lg = s.league;
  return (
    <>
      <PageTitle title={`${year} start/sit hit rate`} sub="How often each manager started the right player when the bench had someone who could have played instead." />
      <YearTabs base="/lineup-center/start-sit" years={getModel().seasons.map((x) => x.year)} active={year} />
      <Plain>
        <p>
          A <strong>decision</strong> is a pair of players on the same team in the same regular-season week: one who started, and one on the
          bench who could legally have taken his spot. That means the same position, or any running back, wide receiver or tight end for a flex
          spot. Benched players who scored 0 or less are left out, since a 0 usually means a bye or an injury. Each pair counts once, so a deep
          bench makes more decisions. Playoff weeks are not counted.
        </p>
        <p>
          A <strong>hit</strong> is a decision where the starter scored at least as many points as the benched player. <strong>Hit rate</strong>{" "}
          is hits divided by decisions.
        </p>
        <p>
          A <strong>close call</strong> is a decision where the two players&apos; season averages before that week were within {CLOSE_GAP}{" "}
          points of each other, and both had at least {CLOSE_GAMES} earlier games that season. A game here is a week with a score other than 0 on
          any league roster. Guessing would get about half of close calls right, so 50% is the coin-flip mark.
        </p>
      </Plain>

      <section className="mt-8 grid gap-3 sm:grid-cols-2">
        <div className="rounded-lg border border-chalk/10 bg-pitch p-5">
          <p className="text-fog">League hit rate</p>
          <p className="display num text-5xl text-bulb">{pct(lg.rate)}</p>
          <p className="mt-1 text-sm text-fog">
            {lg.hits} hits in {lg.decisions} decisions
          </p>
        </div>
        <div className="rounded-lg border border-chalk/10 bg-pitch p-5">
          <p className="text-fog">League close-call hit rate</p>
          <p className="display num text-5xl text-bulb">{lg.closeRate == null ? "-" : pct(lg.closeRate)}</p>
          <p className="mt-1 text-sm text-fog">
            {lg.closeHits} hits in {lg.closeDecisions} close calls. Coin flip: 50%.
          </p>
        </div>
      </section>

      <Section title="Every manager">
        <Scroll>
          <table className="tbl">
            <thead>
              <tr>
                <th>#</th>
                <th>Manager</th>
                <th className="r">Decisions</th>
                <th className="r">Hit rate</th>
                <th className="r">Close calls</th>
                <th className="r">Close-call hit rate</th>
              </tr>
            </thead>
            <tbody>
              {s.managers.map((m, i) => (
                <tr key={m.ownerId}>
                  <td className="num text-fog">{i + 1}</td>
                  <td>
                    <Chip id={m.ownerId} />
                  </td>
                  <td className="r num">
                    {m.hits} of {m.decisions}
                  </td>
                  <td className={`r num font-semibold ${m.rate >= lg.rate ? "text-win" : "text-loss"}`}>{pct(m.rate)}</td>
                  <td className="r num">
                    {m.closeHits} of {m.closeDecisions}
                  </td>
                  <td className={`r num font-semibold ${m.closeRate == null ? "" : m.closeRate >= 0.5 ? "text-win" : "text-loss"}`}>
                    {m.closeRate == null ? "-" : pct(m.closeRate)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Scroll>
        <Plain>
          <p>
            Sorted by hit rate. A hit rate in green is at or above the league&apos;s {pct(lg.rate)}. A close-call hit rate in green is at or above
            the 50% coin-flip mark. Managers with few close calls can swing a lot on one week.
          </p>
        </Plain>
      </Section>

      <Section title="Worst misses">
        <ul className="space-y-3">
          {s.worstMisses.map((d) => (
            <Pair key={`${d.week}-${d.ownerId}-${d.benched.pid}`} d={d} tone="loss" />
          ))}
        </ul>
        <Plain>
          <p>
            The ten decisions where the benched player beat the starter by the most points. Each benched player shows once per week, next to the
            starter he beat by the most.
          </p>
        </Plain>
      </Section>

      <Section title="Best close calls">
        {s.bestCloseCalls.length ? (
          <ul className="space-y-3">
            {s.bestCloseCalls.map((d) => (
              <Pair key={`${d.week}-${d.ownerId}-${d.starter.pid}`} d={d} tone="win" />
            ))}
          </ul>
        ) : (
          <p className="text-fog">No close calls this season.</p>
        )}
        <Plain>
          <p>
            The ten close calls where the starter beat the benched player by the most points. Each starter shows once per week, next to the
            benched player he beat by the most. The averages are season averages before that week.
          </p>
        </Plain>
      </Section>
    </>
  );
}
