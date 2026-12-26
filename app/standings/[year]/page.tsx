import { getModel, manager, season } from "@/lib/league";
import { f1, pct, rec, signed } from "@/lib/format";
import { Chip, Plain, PageTitle, Scroll, YearTabs } from "@/components/ui";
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
      <PageTitle title={`${year} standings`} sub={s.complete ? "Final results." : "So far this season."} />
      <YearTabs base="/standings" years={years} active={year} />
      <Plain>
        <p>
          Ranked by wins, then points scored. The top {s.playoffTeams} make the playoffs (orange line).
          {s.hasMedian && " Each week every team also plays the league's median score, so a team can win twice in one week."}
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
                  <p className="wrap font-semibold">{t.teamName}</p>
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

      <Plain title="What the columns mean">
        <dl className="space-y-2">
          <Term name="Points for and against">Everything your team scored, and everything your opponents scored against you.</Term>
          <Term name="Per week">Your average score in a regular-season week, apart from who you played.</Term>
          <Term name="All-play">The share of games you would have won if every team played every other team every week. The fairest measure of team strength.</Term>
          <Term name="Luck">Wins you got minus wins your scores deserved. Plus means the schedule helped you. Minus means you were robbed.</Term>
        </dl>
      </Plain>
    </>
  );
}

function Term({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="font-semibold">{name}</dt>
      <dd className="text-chalk/90">{children}</dd>
    </div>
  );
}
