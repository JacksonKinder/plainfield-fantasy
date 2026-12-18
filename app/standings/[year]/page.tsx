import { getModel, manager, season } from "@/lib/league";
import { f1, pct, rec, signed } from "@/lib/format";
import { Chip, Plain, PageTitle, Scroll, YearTabs, Section } from "@/components/ui";
import { StandingsView } from "@/components/StandingsView";

export const dynamicParams = false;
export function generateStaticParams() {
  return getModel().seasons.map((s) => ({ year: String(s.year) }));
}

const ordinal = (n: number) => ["", "Champion", "Runner-up", "3rd place", "4th place", "5th place", "6th place"][n] ?? `${n}th`;

export async function generateMetadata({ params }: { params: Promise<{ year: string }> }) {
  const { year } = await params;
  return { title: `${year} standings` };
}

export default async function Standings({ params }: { params: Promise<{ year: string }> }) {
  const year = Number((await params).year);
  const s = season(year);
  const years = getModel().seasons.map((x) => x.year);
  const status = (t: (typeof s.teams)[number]) => {
    if (s.complete) return t.finish ? ordinal(t.finish) : t.madePlayoffs ? "Made playoffs" : "Missed playoffs";
    return t.madePlayoffs ? "In the playoffs" : "Out";
  };
  return (
    <>
      <PageTitle title={`${year} standings`} sub={s.complete ? "Final results." : "Live for the current season."} />
      <YearTabs base="/standings" years={years} active={year} />
      <Plain>
        <p>
          This is the league table. It ranks every team by wins, then by total points scored. The top {s.playoffTeams} teams make the playoffs,
          marked by the orange line.
          {s.hasMedian && " Each week every team also plays a bonus game against the league's middle score, so a team can win twice in one week."}
        </p>
      </Plain>
      <StandingsView
        cutoff={s.playoffTeams}
        teams={s.teams.map((t) => ({ id: t.ownerId, name: manager(t.ownerId).name, team: t.teamName, color: manager(t.ownerId).color, w: t.wins, l: t.losses, t: t.ties }))}
      >
      <Scroll>
        <table className="tbl">
          <thead>
            <tr>
              <th>#</th>
              <th>Team</th>
              <th className="r">Record</th>
              <th className="r">Points for</th>
              <th className="r">Points against</th>
              <th className="r">Per week</th>
              <th className="r">All-play</th>
              <th className="r">Luck</th>
              <th>Finish</th>
            </tr>
          </thead>
          <tbody>
            {s.teams.map((t) => (
              <tr key={t.rosterId} className={t.rank === s.playoffTeams ? "[&>td]:border-b-2 [&>td]:border-b-bulb/60" : ""}>
                <td className="num text-fog">{t.rank}</td>
                <td>
                  <p className="font-semibold">{t.teamName}</p>
                  <p className="text-sm text-fog">
                    <Chip id={t.ownerId} />
                  </p>
                </td>
                <td className="r num">{rec(t.wins, t.losses, t.ties)}</td>
                <td className="r num">{f1(t.pf)}</td>
                <td className="r num">{f1(t.pa)}</td>
                <td className="r num">{f1(t.weeklyAvg)}</td>
                <td className="r num">{t.allPlayGames ? pct(t.allPlayWins / t.allPlayGames) : "-"}</td>
                <td className={`r num ${t.luck > 0.5 ? "text-win" : t.luck < -0.5 ? "text-loss" : ""}`}>{signed(t.luck)}</td>
                <td className={t.finish === 1 ? "font-bold text-bulb" : ""}>{status(t)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Scroll>
      </StandingsView>

      <Section title="How to read the extra columns">
        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Term name="Points for / against">
            Points for is everything your team scored. Points against is everything your opponents scored against you. Big points for with a bad
            record usually means bad luck.
          </Term>
          <Term name="Per week">Your average score in a regular-season week. It shows how strong your team really is, apart from who you played.</Term>
          <Term name="All-play">
            Imagine every team played every other team every week. All-play is the share of those imaginary games you would have won. It is the
            fairest measure of team strength.
          </Term>
          <Term name="Luck">
            Wins you actually got minus wins you should have got from your scores. Plus means the schedule helped you. Minus means you were
            robbed. Zero means you got what you deserved.
          </Term>
        </dl>
      </Section>
    </>
  );
}

function Term({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <div className="rounded-md border border-chalk/10 bg-pitch/60 p-4">
      <dt className="font-semibold text-bulb">{name}</dt>
      <dd className="mt-1 text-[0.95rem] leading-relaxed text-chalk/90">{children}</dd>
    </div>
  );
}
