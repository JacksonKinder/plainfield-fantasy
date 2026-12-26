import { getModel, manager, teamIn } from "@/lib/league";
import { powerRankings, playoffOdds } from "@/lib/analytics";
import { weeklyStories } from "@/lib/stories";
import { TvDeck } from "@/components/TvDeck";
import { LiveBoard } from "@/components/LiveBoard";
import { f1, pct, rec } from "@/lib/format";
import { Plain, PageTitle } from "@/components/ui";

export const metadata = { title: "TV mode" };

export default function Tv() {
  const m = getModel();
  const cur = m.current;
  const power = powerRankings(cur.year).slice(0, 8);
  const odds = playoffOdds(4000);
  const story = weeklyStories(cur.year)[0];
  const prev = m.seasons.filter((s) => s.complete).at(-1);
  const teams = Object.fromEntries(cur.teams.map((t) => [t.rosterId, { team: t.teamName, owner: manager(t.ownerId).name }]));
  const bracket = cur.bracket.flatMap((g) => {
    const [a, b] = g.slots;
    return a.rosterId != null && b.rosterId != null ? [{ week: g.week, a: a.rosterId, b: b.rosterId, label: g.label }] : [];
  });
  const big = "text-2xl";
  const slides = [
    <div key="s" className="overflow-x-auto"><table className="tbl">
      <tbody>
        {cur.teams.map((t) => (
          <tr key={t.rosterId} className={big}>
            <td className="num text-fog">{t.rank}</td>
            <td className="font-semibold">{t.teamName}</td>
            <td className="text-fog">{manager(t.ownerId).name}</td>
            <td className="r num">{rec(t.wins, t.losses, t.ties)}</td>
            <td className="r num text-fog">{f1(t.pf)}</td>
          </tr>
        ))}
      </tbody>
    </table></div>,
    <div key="p" className="overflow-x-auto"><table className="tbl">
      <tbody>
        {power.map((r) => (
          <tr key={r.ownerId} className={big}>
            <td className="num text-fog">{r.rank}</td>
            <td className="font-semibold">{r.teamName}</td>
            <td className="r num text-fog">{r.elo}</td>
            <td className="r num">{pct(r.allPlay)}</td>
          </tr>
        ))}
      </tbody>
    </table></div>,
    <ul key="o" className="space-y-3">
      {odds.rows.map((r) => (
        <li key={r.ownerId} className="flex items-center gap-4 text-2xl">
          <span className="w-72 truncate font-semibold">{r.teamName}</span>
          <div className="h-5 flex-1 rounded bg-chalk/10">
            <div className="h-5 rounded bg-bulb" style={{ width: `${Math.max(2, r.title * 100)}%` }} />
          </div>
          <span className="num w-20 text-right font-bold">{pct(r.title)}</span>
        </li>
      ))}
    </ul>,
    story ? (
      <div key="r" className="max-w-4xl space-y-4 text-2xl leading-relaxed">
        <p className="text-bulb">Week {story.week} recap</p>
        {story.paragraphs.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
        {story.banter.slice(0, 2).map((b, i) => (
          <p key={i} className="text-fog">{b}</p>
        ))}
      </div>
    ) : (
      <p key="r" className="text-2xl text-fog">No recap yet.</p>
    ),
    <LiveBoard key="l" leagueId={cur.leagueId} teams={teams} bracket={bracket} />,
    prev?.champion ? (
      <div key="c" className="text-center">
        <p className="text-3xl text-fog">Reigning champion</p>
        <p className="display text-8xl text-bulb">{teamIn(prev.year, prev.champion)?.teamName}</p>
        <p className="mt-2 text-3xl">{manager(prev.champion).name} · {prev.year}</p>
      </div>
    ) : (
      <p key="c" />
    ),
  ];
  return (
    <>
      <PageTitle title="TV mode" sub="Put this on the big screen." />
      <Plain>
        <p>
          TV mode cycles through the standings, power rankings, title odds, the latest recap, live scores, and the reigning champion, 15 seconds each.
          Press Full screen. Use the left and right arrow keys to move, and the space bar to pause.
        </p>
      </Plain>
      <TvDeck slides={slides} titles={["Standings", "Power rankings", "Title odds", "Weekly recap", "Live scores", "Champion"]} />
    </>
  );
}
