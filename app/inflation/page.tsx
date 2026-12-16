import { inflation, type EraWeek } from "@/lib/insights";
import { manager } from "@/lib/league";
import { f1, f2, pct, signed } from "@/lib/format";
import { Chip, Plain, PageTitle, Scroll, Section } from "@/components/ui";

export const metadata = { title: "Scoring inflation" };

function WeekTable({ rows }: { rows: EraWeek[] }) {
  return (
    <Scroll>
      <table className="tbl">
        <thead>
          <tr>
            <th>Manager</th>
            <th>When</th>
            <th className="r">Raw</th>
            <th className="r">Adjusted</th>
            <th className="r">Raw rank</th>
            <th className="r">Adjusted rank</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((w) => (
            <tr key={`${w.season}-${w.week}-${w.ownerId}`}>
              <td>
                <Chip id={w.ownerId} />
              </td>
              <td className="num text-fog">
                {w.season}, week {w.week}
                {w.label && w.label !== "Wild card" ? ` (${w.label})` : ""}
              </td>
              <td className="r num">{f2(w.raw)}</td>
              <td className="r num font-semibold">{f2(w.adjusted)}</td>
              <td className="r num text-fog">{w.rawRank || "outside 400"}</td>
              <td className="r num text-fog">{w.adjRank || "outside 400"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Scroll>
  );
}

export default function Inflation() {
  const { seasons, allTimeMean, weeks, weeksByRaw, champions } = inflation();
  return (
    <>
      <PageTitle title="Scoring inflation" sub="Is a 150 point week worth the same in every season? Here is the era adjusted view." />
      <Plain>
        <p>
          Scoring is not the same every year. Rules, lineups, and the NFL itself change what a normal week looks like. To compare across seasons we
          scale every score by that season&apos;s average: <strong>adjusted = score divided by the season average, times the all-time average</strong>{" "}
          ({f1(allTimeMean)}). An adjusted score tells you what the week would be worth in a season that scored at the all-time average.
        </p>
        <p>Season averages use regular season games only. Top weeks and the adjusted lists include title bracket games too. Consolation games, third and fifth place games, and median games are ignored.</p>
      </Plain>

      <Section title="Scoring by season">
        <Scroll>
          <table className="tbl">
            <thead>
              <tr>
                <th>Season</th>
                <th className="r">Team scores</th>
                <th className="r">Mean</th>
                <th className="r">Median</th>
                <th className="r">Spread</th>
                <th className="r">Vs all-time mean</th>
                <th>Top week</th>
                <th>Starting lineup</th>
              </tr>
            </thead>
            <tbody>
              {seasons.map((s) => (
                <tr key={s.year}>
                  <td className="num font-semibold">{s.year}</td>
                  <td className="r num text-fog">{s.games}</td>
                  <td className="r num font-semibold">{f1(s.mean)}</td>
                  <td className="r num">{f1(s.median)}</td>
                  <td className="r num text-fog">{f1(s.stdev)}</td>
                  <td className={`r num ${s.index > 1.005 ? "text-win" : s.index < 0.995 ? "text-loss" : ""}`}>{signed((s.index - 1) * 100)}%</td>
                  <td className="num">
                    {f2(s.top.points)} <span className="text-fog">{manager(s.top.ownerId).name}, week {s.top.week}</span>
                  </td>
                  <td className="text-sm text-fog">{s.lineup}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Scroll>
        <p className="mt-3 max-w-[68ch] text-sm text-fog">Spread is the standard deviation of team scores. The lineup column is read from each season&apos;s league settings.</p>
      </Section>

      <Section title="All-time top 20 weeks, once adjusted">
        <WeekTable rows={weeks} />
      </Section>

      <Section title="All-time top 20 weeks, raw scores">
        <WeekTable rows={weeksByRaw} />
      </Section>

      <Section title="Champions, ranked once adjusted">
        <Scroll>
          <table className="tbl">
            <thead>
              <tr>
                <th>Adjusted rank</th>
                <th>Champion</th>
                <th>Season</th>
                <th className="r">Raw average</th>
                <th className="r">Adjusted average</th>
                <th className="r">Above league average</th>
                <th className="r">Raw rank</th>
              </tr>
            </thead>
            <tbody>
              {champions.map((c) => (
                <tr key={c.season}>
                  <td className="num text-fog">{c.adjRank}</td>
                  <td>
                    <p className="font-semibold">{c.teamName}</p>
                    <p className="text-sm text-fog">
                      <Chip id={c.ownerId} />
                    </p>
                  </td>
                  <td className="num">{c.season}</td>
                  <td className="r num">{f1(c.raw)}</td>
                  <td className="r num font-semibold">{f1(c.adjusted)}</td>
                  <td className="r num">{pct(c.aboveAvg)}</td>
                  <td className="r num text-fog">{c.rawRank}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Scroll>
        <p className="mt-3 max-w-[68ch] text-sm text-fog">Averages are regular season points per week for the team that won the title. Only finished seasons are listed.</p>
      </Section>
    </>
  );
}
