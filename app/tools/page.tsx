import Link from "next/link";
import { getModel } from "@/lib/league";
import { PageTitle } from "@/components/ui";

export const metadata = { title: "Tools" };

export default function Tools() {
  const y = getModel().current.year;
  const tools = [
    ["Lineup lab", `/lineup-center/lineup-lab/${y}`, "Go back to any week, swap players in and out of the lineup, and see if the result would have flipped."],
    ["Parallel league", "/parallel", "Replay league history with different rules, like no median game or 8 playoff teams, and crown alternate champions."],
    ["Playoff path", "/title-odds/playoff-path", "What each team still alive needs to win the title, step by step, with the odds of each step."],
    ["Regret machine", `/lineup-center/regret/${y}`, "Every loss a better lineup would have won, with the exact swap that would have done it."],
    ["Trade analyzer", "/trade-center/analyzer", "Pick players on both sides of a trade and see how each team's starting lineup changes."],
    ["What would history say?", "/trade-center/history-check", "Build a trade idea and see how the most similar trades in league history turned out."],
    ["Draft day", "/drafts/draft-day", "A mock draft against bots using real ADP, plus a keeper helper that finds the best bargains on your roster."],
    ["Keeper values", "/drafts/keepers", "Every rostered player's keeper value, ranked team by team, with the best keeper highlighted."],
    ["Playoff scenarios", "/title-odds/scenarios", "Click who wins each playoff game and see how likely that exact path is."],
    ["What-if scoring", "/tools/scoring", "Replay this season with standard, half-PPR, or 6-point passing TDs and see who would have moved up or down."],
    ["Compare managers", "/rivalry-center/compare", "Pick any two managers and jump to their full head-to-head page."],
    ["Matchup previews", "/preview", "A broadcast-style preview of next week's games with win estimates and key players."],
    ["Roster strength", "/rosters", "How every team stacks up at QB, RB, WR, TE, and FLEX, with injury counts."],
    ["Defense vs position", "/defense-vs-position", "Which NFL defenses give up the most fantasy points to each position."],
  ];
  return (
    <>
      <PageTitle title="Tools" sub="Things you can play with." />
      <ul className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
        {tools.map(([name, href, blurb]) => (
          <li key={href}>
            <Link href={href} className="block h-full rounded-lg border border-chalk/10 bg-pitch p-5 transition-colors hover:border-bulb/60 hover:bg-sideline">
              <p className="display text-3xl text-bulb">{name}</p>
              <p className="mt-2 leading-relaxed text-chalk/90">{blurb}</p>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
