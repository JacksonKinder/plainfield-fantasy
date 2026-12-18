import { matchupDna, flexMix, GROUPS } from "@/lib/matchup";
import { getModel, manager } from "@/lib/league";
import { MatchupExplorer } from "@/components/MatchupExplorer";
import { Chip, PageTitle, Plain, Scroll, Section, Takeaway } from "@/components/ui";
import { pct, signed } from "@/lib/format";

export const metadata = { title: "Matchup DNA" };

const OWNER = "869661286601011200"; // kinderrrrrrrr, the site owner

export default function MatchupDnaPage() {
  const d = matchupDna();
  const mix = flexMix();
  const years = getModel().seasons.map((s) => s.year);
  const ids = new Set(d.rows.map((r) => r.ownerId));
  const managers = [...ids].map((id) => ({ id, name: manager(id).name, color: manager(id).color })).sort((a, b) => a.name.localeCompare(b.name));
  const mostMet = [...d.pairs].sort((a, b) => b.meetings - a.meetings)[0];
  const mine = d.pairs.filter((p) => p.a === OWNER || p.b === OWNER).sort((a, b) => b.meetings - a.meetings)[0];
  const start: [string, string] = mine ? [OWNER, mine.a === OWNER ? mine.b : mine.a] : [mostMet.a, mostMet.b];
  const decidedTotals = Object.fromEntries(GROUPS.map((g) => [g, d.pairs.reduce((a, p) => a + p.decided[g], 0)]));
  const decidedAll = Object.values(decidedTotals).reduce((a, b) => a + b, 0) || 1;
  const topDecider = [...GROUPS].sort((a, b) => decidedTotals[b] - decidedTotals[a])[0];
  const best = (g: (typeof GROUPS)[number]) => [...d.rows].filter((r) => r.edge[g] != null).sort((a, b) => (b.edge[g] as number) - (a.edge[g] as number))[0];
  return (
    <>
      <PageTitle title="Matchup DNA" sub="Where each manager's points come from, and which positions decide games." />
      <Plain>
        <p>
          Lineups are split by the slot a player started in (QB, RB, WR, TE, FLEX, K, DEF, which existed only in 2022 and 2023). A manager&apos;s{" "}
          <strong>edge</strong> is their points per game at a position minus the league average that season. A position&apos;s <strong>swing</strong>{" "}
          in a meeting is how much it favored the winner; the biggest swing is the position that decided the game. Ties decide nothing, and
          consolation and placement games are left out.
        </p>
        <p>
          Across all meetings, {topDecider} decided the most games ({pct(decidedTotals[topDecider] / decidedAll)} of decided meetings).
        </p>
      </Plain>

      <Section title="Head-to-head explorer">
        <MatchupExplorer managers={managers} pairs={d.pairs} groups={GROUPS} start={start} />
      </Section>

      <Section title="Each manager's edge by position" note={<p className="mt-2 text-fog">Points a game above or below the league average at each position. Green is better than average, red is worse. Total adds up every position's edge in each game (DEF only counts in 2022 and 2023) and averages that over all games, so it can differ from the sum of the columns.</p>}>
        <Scroll>
          <table className="tbl">
            <thead>
              <tr>
                <th>Manager</th>
                <th className="r">Games</th>
                {GROUPS.map((g) => (
                  <th key={g} className="r">
                    {g}
                  </th>
                ))}
                <th className="r">Total</th>
              </tr>
            </thead>
            <tbody>
              {d.rows.map((r) => (
                <tr key={r.ownerId}>
                  <td>
                    <Chip id={r.ownerId} />
                  </td>
                  <td className="r num">{r.weeks}</td>
                  {GROUPS.map((g) => {
                    const v = r.edge[g];
                    return (
                      <td key={g} className={`r num ${v == null ? "text-fog" : v >= 1 ? "text-win" : v <= -1 ? "text-loss" : ""}`}>
                        {v == null ? "" : signed(v)}
                      </td>
                    );
                  })}
                  <td className="r num font-semibold">{signed(r.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Scroll>
      </Section>

      <Section title="Position leaders">
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {GROUPS.map((g) => {
            const b = best(g);
            if (!b) return null;
            return (
              <li key={g} className="rounded-md border border-chalk/10 bg-pitch/60 px-4 py-3">
                <p className="display text-xl text-bulb">{g}</p>
                <p className="mt-1">
                  <Chip id={b.ownerId} />
                </p>
                <p className="num mt-1 text-sm text-fog">{signed(b.edge[g] as number)} a game over the league</p>
              </li>
            );
          })}
        </ul>
      </Section>

      <Section title="Who fills FLEX">
        <Scroll>
          <table className="tbl">
            <thead>
              <tr>
                <th>Season</th>
                <th className="r">RB</th>
                <th className="r">WR</th>
                <th className="r">TE</th>
              </tr>
            </thead>
            <tbody>
              {years
                .filter((y) => mix[y])
                .map((y) => (
                  <tr key={y}>
                    <td className="num">{y}</td>
                    {["RB", "WR", "TE"].map((p) => (
                      <td key={p} className="r num">
                        {pct(mix[y][p] ?? 0)}
                      </td>
                    ))}
                  </tr>
                ))}
            </tbody>
          </table>
        </Scroll>
        <p className="mt-2 text-sm text-fog">Share of all FLEX starts each season, every team and week.</p>
      </Section>
      {d.rows.length > 1 && (() => {
        const byTotal = [...d.rows].sort((a, b) => b.total - a.total);
        return (
          <Takeaway
            points={[
              `${topDecider} decides the most head-to-head games (${pct(decidedTotals[topDecider] / decidedAll)}), so a strong ${topDecider} is worth the most in a single matchup.`,
              `${manager(byTotal[0].ownerId).name} has the biggest all-around edge, ${signed(byTotal[0].total)} points a game over the league average. ${manager(byTotal.at(-1)!.ownerId).name} has the smallest (${signed(byTotal.at(-1)!.total)}).`,
            ]}
          />
        );
      })()}
    </>
  );
}
