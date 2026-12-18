import Link from "next/link";
import { getModel, manager, season, teamIn } from "@/lib/league";
import { rosterWeeks, lineups } from "@/lib/analytics";
import { weeklyScores } from "@/lib/series";
import { LineChart } from "@/components/charts";
import { f1, f2, pct, rec, signed } from "@/lib/format";
import { Chip, Plain, PageTitle, Scroll, Section } from "@/components/ui";

export const dynamicParams = false;
export function generateStaticParams() {
  return getModel().seasons.flatMap((s) => s.teams.map((t) => ({ id: t.ownerId, year: String(s.year) })));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string; year: string }> }) {
  const { id, year } = await params;
  return { title: `${manager(decodeURIComponent(id)).name} ${year}` };
}

export default async function TeamSeason({ params }: { params: Promise<{ id: string; year: string }> }) {
  const { id: rawId, year: y } = await params;
  const id = decodeURIComponent(rawId);
  const year = Number(y);
  const m = getModel();
  const s = season(year);
  const t = teamIn(year, id)!;
  const me = manager(id);
  const games = m.games
    .filter((g) => g.season === year && g.kind !== "consolation" && (g.a.ownerId === id || g.b.ownerId === id))
    .sort((a, b) => a.week - b.week)
    .map((g) => {
      const mine = g.a.ownerId === id ? g.a : g.b;
      const opp = mine === g.a ? g.b : g.a;
      return { week: g.week, label: g.label, pts: mine.points, oppPts: opp.points, opp: opp.ownerId };
    })
    .filter((g) => g.pts > 0);
  const ws = weeklyScores(year);
  const mine = ws.series.find((x) => x.ownerId === id);
  const avg = ws.weeks.map((_, i) => {
    const v = ws.series.map((x) => x.values[i]).filter((q): q is number => q != null);
    return v.reduce((a, b) => a + b, 0) / (v.length || 1);
  });
  const eff = lineups(year).teams.find((x) => x.ownerId === id);
  const moves = m.moves.filter((mv) => mv.season === year && mv.teams.some((x) => x.ownerId === id));
  void rosterWeeks;
  const finish = t.finish === 1 ? "Champion" : t.finish === 2 ? "Runner-up" : t.finish ? `${t.finish}th place`.replace("3th", "3rd") : t.madePlayoffs ? "Made the playoffs" : "Missed the playoffs";
  return (
    <>
      <PageTitle title={t.teamName} sub={`${me.name} · ${year}`} />
      <p className="mt-2">
        <Link href={`/rosters/history/${encodeURIComponent(id)}/${year}`} className="text-bulb underline pointer-coarse:inline-block pointer-coarse:py-2">
          See this roster week by week
        </Link>
      </p>
      <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ["Record", rec(t.wins, t.losses, t.ties)],
          ["Rank", `${t.rank} of ${s.teams.length}`],
          ["Points for", f1(t.pf)],
          ["Finish", s.complete ? finish : t.madePlayoffs ? "In the playoffs" : "Out"],
          ["Per week", f1(t.weeklyAvg)],
          ["Luck", signed(t.luck)],
          ["Lineup efficiency", eff ? pct(eff.efficiency) : "-"],
          ["Points against", f1(t.pa)],
        ].map(([k, v]) => (
          <div key={k} className="rounded-md border border-chalk/10 bg-pitch p-3">
            <dt className="text-sm text-fog">{k}</dt>
            <dd className="display num mt-1 text-3xl">{v}</dd>
          </div>
        ))}
      </dl>
      <Plain>
        <p>
          This page is one team&apos;s season. The chart compares its weekly score to the league average. Above the grey line means a better-than-average
          week. The table lists every game.
        </p>
      </Plain>

      {mine && (
        <Section title="Weekly scores vs. the league">
          <LineChart
            ariaLabel={`${t.teamName} weekly scores compared to the league average`}
            labels={ws.weeks.map((w) => `Wk ${w}`)}
            step={20}
            series={[
              { id: "avg", label: "League average", color: "#b4c4f2", values: avg },
              { id: id, label: t.teamName, color: me.color, values: mine.values },
            ]}
          />
        </Section>
      )}

      <Section title="Every game">
        <Scroll>
          <table className="tbl">
            <thead>
              <tr>
                <th>Week</th>
                <th>Opponent</th>
                <th className="r">Score</th>
                <th className="r">Their score</th>
                <th>Result</th>
              </tr>
            </thead>
            <tbody>
              {games.map((g) => (
                <tr key={g.week}>
                  <td className="num text-fog">
                    {g.week}
                    {g.label && g.label !== "Wild card" ? ` · ${g.label}` : ""}
                  </td>
                  <td>
                    <Chip id={g.opp} />
                  </td>
                  <td className="r num font-semibold">{f2(g.pts)}</td>
                  <td className="r num">{f2(g.oppPts)}</td>
                  <td className={g.pts > g.oppPts ? "font-bold text-win" : "text-loss"}>{g.pts > g.oppPts ? "Win" : g.pts < g.oppPts ? "Loss" : "Tie"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Scroll>
      </Section>

      <Section title="Roster moves">
        <ul className="divide-y divide-chalk/10 rounded-md border border-chalk/10 bg-pitch/60">
          {moves.map((mv, i) => {
            const side = mv.teams.find((x) => x.ownerId === id)!;
            return (
              <li key={i} className="px-4 py-2 text-sm">
                <span className="rounded bg-chalk/10 px-2 py-0.5 text-xs">{mv.kind}</span> <span className="num text-fog">week {mv.week}</span>
                {side.gets.length > 0 && <span className="text-win"> + {side.gets.join(", ")}</span>}
                {side.gives.length > 0 && <span className="text-loss"> − {side.gives.join(", ")}</span>}
              </li>
            );
          })}
          {!moves.length && <li className="px-4 py-3 text-fog">No moves this season.</li>}
        </ul>
      </Section>
      <p className="mt-8 text-sm text-fog">
        <Link href={`/teams/${encodeURIComponent(id)}`} className="text-bulb underline">
          Back to {me.name}&apos;s career page
        </Link>
      </p>
    </>
  );
}
