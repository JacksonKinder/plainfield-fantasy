import { playoffOdds } from "@/lib/analytics";
import { pct } from "@/lib/format";
import { Chip, Plain, PageTitle, Scroll, Takeaway } from "@/components/ui";

export const metadata = { title: "Title odds" };

export default function PlayoffOdds() {
  const o = playoffOdds();
  return (
    <>
      <PageTitle title="Title odds" sub={`${o.season} playoffs, simulated ${o.sims.toLocaleString()} times.`} />
      <Plain>
        <p>
          {o.undecided
            ? "We play the rest of the playoff bracket 20,000 times on a computer. In each simulated game both teams get a random score based on how they have actually scored this year, with a bigger weight on recent weeks. The team with the higher score advances. The table counts how often each team reaches each round and wins the title."
            : "The playoffs are over, so every game in the bracket is already decided."}{" "}
          These are estimates, not promises. One bad injury or a huge week from the other side can flip everything.
        </p>
      </Plain>
      <Scroll>
        <table className="tbl">
          <thead>
            <tr>
              <th>Seed</th>
              <th>Team</th>
              <th className="r">Typical score</th>
              <th className="r">Swing</th>
              <th className="r">Reaches semifinals</th>
              <th className="r">Reaches final</th>
              <th>Wins title</th>
            </tr>
          </thead>
          <tbody>
            {o.rows.map((r) => (
              <tr key={r.ownerId}>
                <td className="num text-fog">{r.seed}</td>
                <td>
                  <p className="font-semibold">{r.teamName}</p>
                  <p className="text-sm text-fog">
                    <Chip id={r.ownerId} />
                  </p>
                </td>
                <td className="r num">{r.mean}</td>
                <td className="r num">±{r.stdev}</td>
                <td className="r num">{pct(r.semis)}</td>
                <td className="r num">{pct(r.final)}</td>
                <td className="min-w-[10rem]">
                  <div className="flex items-center gap-2">
                    <div className="h-2 flex-1 rounded bg-chalk/10">
                      <div className="h-2 rounded bg-bulb" style={{ width: `${Math.max(2, r.title * 100)}%` }} />
                    </div>
                    <span className="num w-14 text-right font-semibold">{pct(r.title)}</span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Scroll>
      <Plain title="What the columns mean">
        <p>
          <strong>Typical score</strong> is the team&apos;s expected score in a game, a blend of its season average and its last six weeks.{" "}
          <strong>Swing</strong> is how much its weekly score usually bounces up or down. A team with a big swing is a bigger gamble: it can blow
          up or flop. The top seeds that skip the first round already count as reaching the semifinals.
        </p>
      </Plain>
      {o.undecided && o.rows.length > 0 && (() => {
        const fav = [...o.rows].sort((a, b) => b.title - a.title);
        const alive = fav.filter((r) => r.title > 0);
        return (
          <Takeaway
            points={[
              `${fav[0].teamName} is the favorite, winning the title in ${pct(fav[0].title)} of the simulations.`,
              fav[1] && fav[1].title > 0 && `${fav[1].teamName} is next at ${pct(fav[1].title)}.`,
              alive.length > 2 && `${alive.length} teams can still win it, and even the longest shot wins about ${pct(alive.at(-1)!.title)} of the time.`,
              fav[0].title < 0.5 ? "No one is more likely than not to win, so the title is still wide open." : "One team is more likely than not to win, but one bad week can still end it.",
            ]}
          />
        );
      })()}
    </>
  );
}
