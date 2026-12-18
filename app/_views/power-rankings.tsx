import { getModel, manager } from "@/lib/league";
import { eloRatings, powerRankings } from "@/lib/analytics";
import { f1, pct } from "@/lib/format";
import { Chip, Plain, PageTitle, Scroll, Section, Takeaway, YearTabs } from "@/components/ui";

export const dynamicParams = false;
export function generateStaticParams() {
  return getModel().seasons.map((s) => ({ year: String(s.year) }));
}

export async function generateMetadata({ params }: { params: Promise<{ year: string }> }) {
  const { year } = await params;
  return { title: `${year} power rankings` };
}

export default async function Power({ params }: { params: Promise<{ year: string }> }) {
  const year = Number((await params).year);
  const m = getModel();
  const rows = powerRankings(year);
  const elo = [...eloRatings().entries()].sort((a, b) => b[1].rating - a[1].rating);
  return (
    <>
      <PageTitle title={`${year} power rankings`} sub="Who is actually the best team right now, not just who has the best record." />
      <YearTabs base="/title-odds/power-rankings" years={m.seasons.map((s) => s.year)} active={year} />
      <Plain>
        <p>
          Power rankings are our opinion, built from math. We blend three things: how often a team would beat everyone else in a typical week
          (45%), how well it has scored over the last four weeks (35%), and its win rate (20%). Recent scoring matters because rosters change
          with injuries and trades. The arrow shows how far a team moved since the week before.
        </p>
      </Plain>
      <Scroll>
        <table className="tbl">
          <thead>
            <tr>
              <th>#</th>
              <th>Team</th>
              <th className="r">Move</th>
              <th className="r">Strength rating</th>
              <th className="r">Beats league</th>
              <th className="r">Last 4 weeks</th>
              <th className="r">Season avg</th>
              <th className="r">Win rate</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.ownerId}>
                <td className="num text-fog">{r.rank}</td>
                <td className="!whitespace-normal">
                  <p className="font-semibold">{r.teamName}</p>
                  <p className="text-sm text-fog">
                    <Chip id={r.ownerId} />
                  </p>
                  <p className="mt-1 max-w-[52ch] text-sm leading-snug text-fog">{r.blurb}</p>
                </td>
                <td className={`r num ${r.move && r.move > 0 ? "text-win" : r.move && r.move < 0 ? "text-loss" : "text-fog"}`}>
                  {r.move == null ? "-" : r.move > 0 ? `▲ ${r.move}` : r.move < 0 ? `▼ ${-r.move}` : "–"}
                </td>
                <td className="r num">{r.elo}</td>
                <td className="r num">{pct(r.allPlay)}</td>
                <td className="r num">{f1(r.last4)}</td>
                <td className="r num">{f1(r.seasonAvg)}</td>
                <td className="r num">{pct(r.winPct)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Scroll>

      <Section title="Manager Elo ratings, all time">
        <Scroll>
          <table className="tbl">
            <thead>
              <tr>
                <th>#</th>
                <th>Manager</th>
                <th className="r">Rating now</th>
                <th className="r">Peak</th>
                <th className="r">Games</th>
              </tr>
            </thead>
            <tbody>
              {elo.map(([id, e], i) => (
                <tr key={id} className={manager(id).active ? "" : "opacity-60"}>
                  <td className="num text-fog">{i + 1}</td>
                  <td>
                    <Chip id={id} />
                  </td>
                  <td className="r num font-semibold">{Math.round(e.rating)}</td>
                  <td className="r num">{Math.round(e.peak)}</td>
                  <td className="r num">{e.games}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Scroll>
        <Plain title="What is Elo?">
          <p>
            Elo is the rating system used in chess. Everyone starts at 1500. Beat someone and you gain points. Beat a strong opponent and you gain
            more. Lose to a weak one and you lose more. After every game since 2022 the ratings update, so this table shows who has been
            winning the games that matter. Greyed-out names are managers who have left. The strength rating column in the table above is the same
            number.
          </p>
        </Plain>
      </Section>
      {rows.length > 0 && (() => {
        const hot = [...rows].sort((a, b) => b.last4 - b.seasonAvg - (a.last4 - a.seasonAvg))[0];
        const cold = [...rows].sort((a, b) => a.last4 - a.seasonAvg - (b.last4 - b.seasonAvg))[0];
        const byWins = [...rows].sort((a, b) => b.winPct - a.winPct);
        const gap = rows.find((r) => Math.abs(r.rank - (byWins.findIndex((x) => x.ownerId === r.ownerId) + 1)) >= 4);
        return (
          <Takeaway
            points={[
              `${rows[0].teamName} is the strongest team: it would beat ${pct(rows[0].allPlay)} of the league in a typical week.`,
              hot.last4 - hot.seasonAvg >= 5 && `${hot.teamName} is heating up: ${f1(hot.last4 - hot.seasonAvg)} points a week above its season average lately.`,
              cold.last4 - cold.seasonAvg <= -5 && `${cold.teamName} is cooling off: ${f1(cold.seasonAvg - cold.last4)} points a week below its season average lately.`,
              gap &&
                `${gap.teamName} ranks ${gap.rank} here but ${byWins.findIndex((x) => x.ownerId === gap.ownerId) + 1} by win rate, so its record ${gap.rank < byWins.findIndex((x) => x.ownerId === gap.ownerId) + 1 ? "undersells" : "oversells"} it.`,
            ]}
          />
        );
      })()}
    </>
  );
}
