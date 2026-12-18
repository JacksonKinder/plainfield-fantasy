import Link from "next/link";
import { getModel } from "@/lib/league";
import { PageTitle, Section } from "@/components/ui";
import { HUBS } from "../_hub/hubs";

export const metadata = { title: "Analytics" };

export default function Analytics() {
  const y = getModel().current.year;
  const tools = [
    ["Weekly recaps", `/recaps/${y}`, "A written recap of every finished week with awards for the top team, top player, bad beats, and lineup regrets, plus some friendly banter."],
    ["Achievements", "/league-history/achievements", "Badges earned from real history, like Sniper, Paper tiger, Waiver wizard, and Draft savant."],
    ["Hall of shame", "/league-history/hall-of-shame", "The lowest scores, worst lineup decisions, worst trades, and biggest draft busts of all time."],
    ["Yearbook", `/yearbook/${y}`, "A printable one-page summary of each season: champion, awards, memorable moments, and final standings."],
    ["Live scores", "/live", "A game-day scoreboard that refreshes by itself every minute."],
    ["Charts", `/charts/${y}`, "Line charts, an animated points race, a luck map, and Elo ratings over time."],
    ["Time machine", `/time-machine/${y}`, "Drag a slider to see the standings at the end of any week."],
    ["Best ever", "/league-history/best-ever", "All-time lists: best players, trades, waiver adds, draft picks, drafts, and teams."],
    ["GOAT ranking", "/league-history/goat", "A transparent points system that ranks every manager in history."],
    ["Timeline and milestones", "/league-history/timeline", "The league's story year by year, plus who is closing in on a round number."],
    ["Players", "/players", "Search any player to see his history in this league."],
    ["Wrapped", "/wrapped", "Your season as a story, one card at a time."],
    ["Tools", "/tools", "Trade analyzer, mock draft, keeper helper, playoff scenarios, and what-if scoring."],
  ];
  return (
    <>
      <PageTitle title="Analytics" sub="The tools that go deeper than the standings." />
      <ul className="mt-8 grid gap-4 sm:grid-cols-2">
        {HUBS.map((h) => (
          <li key={h.slug}>
            <Link href={`/${h.slug}`} className="block h-full rounded-lg border border-chalk/10 bg-pitch p-5 transition-colors hover:border-bulb/60 hover:bg-sideline">
              <p className="display text-3xl text-bulb">{h.title}</p>
              <p className="mt-2 leading-relaxed text-chalk/90">{h.sub}</p>
              <p className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-sm text-fog">
                {h.tabs.map((t) => (
                  <span key={t.key}>{t.label}</span>
                ))}
              </p>
            </Link>
          </li>
        ))}
      </ul>
      <Section title="More to explore">
      <ul className="grid gap-4 sm:grid-cols-2">
        {tools.map(([name, href, blurb]) => (
          <li key={href}>
            <Link href={href} className="block h-full rounded-lg border border-chalk/10 bg-pitch p-5 transition-colors hover:border-bulb/60 hover:bg-sideline">
              <p className="display text-3xl text-bulb">{name}</p>
              <p className="mt-2 leading-relaxed text-chalk/90">{blurb}</p>
            </Link>
          </li>
        ))}
      </ul>
      </Section>
      <p className="mt-8 text-sm text-fog">
        NFL data from <a className="text-bulb underline" href="https://github.com/nflverse">nflverse</a>. Draft ADP from{" "}
        <a className="text-bulb underline" href="https://fantasyfootballcalculator.com">Fantasy Football Calculator</a>. League data from Sleeper.
      </p>
    </>
  );
}
