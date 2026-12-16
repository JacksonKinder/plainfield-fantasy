import Link from "next/link";
import { getModel } from "@/lib/league";
import { PageTitle } from "@/components/ui";

export const metadata = { title: "Analytics" };

export default function Analytics() {
  const y = getModel().current.year;
  const tools = [
    ["Power rankings", `/power-rankings/${y}`, "Who is really the best team right now? A rating that looks at scoring, recent form, and every manager's all-time Elo."],
    ["Title odds", "/playoff-odds", "The playoff bracket simulated 20,000 times, showing every team's chance to reach the final and win it."],
    ["Luck and schedule", `/luck/${y}`, "How many wins were earned and how many were gifted by the schedule. Includes a table of what everyone's record would be on anyone else's schedule."],
    ["Lineup efficiency", `/lineups/${y}`, "Compares each lineup to the best one possible. Shows who leaves the most points on the bench."],
    ["Draft lab", `/draft-lab/${y}`, "Grades every draft pick by the points it produced compared to what that spot usually gives. Finds the steals and busts."],
    ["Trade ledger", "/trades", "Every trade, scored by the points each side received minus the points they gave up."],
    ["Waiver wire value", "/waivers", "Which pickups became real starters, and which managers find the most value on the wire."],
    ["Regression radar", "/regression", "Real NFL usage vs. production. Shows which players are scoring more than their chances justify (sell-high) and which are due to heat up (buy-low)."],
    ["Weekly recaps", `/recaps/${y}`, "A written recap of every finished week with awards for the top team, top player, bad beats, and lineup regrets, plus some friendly banter."],
    ["Achievements", "/achievements", "Badges earned from real history, like Sniper, Paper tiger, Waiver wizard, and Draft savant."],
    ["Hall of shame", "/hall-of-shame", "The lowest scores, worst lineup decisions, worst trades, and biggest draft busts of all time."],
    ["Yearbook", `/yearbook/${y}`, "A printable one-page summary of each season: champion, awards, memorable moments, and final standings."],
    ["Live scores", "/live", "A game-day scoreboard that refreshes by itself every minute."],
    ["Charts", `/charts/${y}`, "Line charts, an animated points race, a luck map, and Elo ratings over time."],
    ["Time machine", `/time-machine/${y}`, "Drag a slider to see the standings at the end of any week."],
    ["Best ever", "/best-ever", "All-time lists: best players, trades, waiver adds, draft picks, drafts, and teams."],
    ["GOAT ranking", "/goat", "A transparent points system that ranks every manager in history."],
    ["Timeline and milestones", "/timeline", "The league's story year by year, plus who is closing in on a round number."],
    ["Players", "/players", "Search any player to see his history in this league."],
    ["Wrapped", "/wrapped", "Your season as a story, one card at a time."],
    ["Tools", "/tools", "Trade analyzer, mock draft, keeper helper, playoff scenarios, and what-if scoring."],
    ["Waiver radar", "/waiver-radar", "The best free agents right now, ranked by recent points and by how many real chances they are getting."],
  ];
  return (
    <>
      <PageTitle title="Analytics" sub="The tools that go deeper than the standings." />
      <ul className="mt-8 grid gap-4 sm:grid-cols-2">
        {tools.map(([name, href, blurb]) => (
          <li key={href}>
            <Link href={href} className="block h-full rounded-lg border border-chalk/10 bg-pitch p-5 transition-colors hover:border-bulb/60 hover:bg-sideline">
              <p className="display text-3xl text-bulb">{name}</p>
              <p className="mt-2 leading-relaxed text-chalk/90">{blurb}</p>
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-8 text-sm text-fog">
        NFL data from <a className="text-bulb underline" href="https://github.com/nflverse">nflverse</a>. Draft ADP from{" "}
        <a className="text-bulb underline" href="https://fantasyfootballcalculator.com">Fantasy Football Calculator</a>. League data from Sleeper.
      </p>
    </>
  );
}
