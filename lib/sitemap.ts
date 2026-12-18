// One list of every page, grouped into the same five sections as the top menu. The "All pages" menu, the section
// landing pages, /explore and search all read it, so they never drift apart. Feature pages from lib/meta/* are
// sorted into a section by address below.
import { wave3Links } from "./meta";

export type SiteLink = { label: string; href: string; blurb: string };
export type SiteSection = { title: string; links: SiteLink[] };
export type SiteGroup = { key: SectionKey; title: string; href: string; blurb: string; sections: SiteSection[]; links: SiteLink[] };
export type SectionKey = "week" | "history" | "analytics" | "tools" | "fun";

const l = (label: string, href: string, blurb: string): SiteLink => ({ label, href, blurb });

/** Which section and sub-list a lib/meta feature page goes in. Anything not listed is an advanced analytics page. */
const FEATURE_HOME: Record<string, [SectionKey, string]> = {
  "/projections": ["week", "This week"],
  "/me": ["week", "This week"],
  "/alerts": ["week", "App"],
  "/whats-new": ["week", "App"],
  "/install": ["week", "App"],
  "/gazette": ["week", "This week"],
  "/museum": ["history", "Story of the league"],
  "/big-plays": ["fun", "Watch"],
  "/replay-vault": ["fun", "Watch"],
  "/tournament": ["fun", "Games"],
  "/fight-night": ["fun", "Games"],
  "/stadium": ["fun", "Games"],
  "/drafts/redraft": ["analytics", "Drafts and moves"],
};

export function siteGroups(y: number): SiteGroup[] {
  const groups: Omit<SiteGroup, "links">[] = [
    {
      key: "week",
      title: "This week",
      href: "/",
      blurb: "Scores, matchups and news for the current week.",
      sections: [
        {
          title: "This week",
          links: [
            l("Live scores", "/live", "Game-day scores that update every minute."),
            l("Matchup previews", "/preview", "This week's games and who is favored."),
            l("Weekly recaps", `/recaps/${y}`, "A short story of every finished week."),
            l("Weekly awards", `/awards/${y}`, "Top score, worst beat, bench blunders."),
            l("Forecast", "/forecast", "This week as a weather report."),
            l("Transactions", `/transactions/${y}`, "Every add, drop and trade."),
          ],
        },
        { title: "App", links: [l("TV mode", "/tv", "A big-screen view for game day.")] },
      ],
    },
    {
      key: "history",
      title: "History",
      href: "/history",
      blurb: "Champions, records, rivalries and every season since 2022.",
      sections: [
        {
          title: "Champions and records",
          links: [
            l("Trophy room", "/trophy-room", "Every champion and final."),
            l("Records", "/records", "Highest scores, longest streaks, best seasons."),
            l("Best ever", "/league-history/best-ever", "Top players, trades, picks and teams."),
            l("GOAT ranking", "/league-history/goat", "Every manager ranked all time."),
            l("Hall of fame", "/league-history/hall-of-fame", "Who has made it, and why."),
            l("Hall of shame", "/league-history/hall-of-shame", "The worst weeks and decisions."),
            l("Greatest games", "/greatest-games", "The 25 most dramatic games."),
          ],
        },
        {
          title: "Teams and rosters",
          links: [
            l("Roster history", "/rosters/history", "Any team's roster, week by week."),
            l("Players", "/players", "Every player who has been on a roster."),
            l("Rivalries", "/rivalry-center/rivalries", "Head-to-head records for every pair."),
            l("Rivalry heat", "/rivalry-center/rivalry-heat", "The hottest rivalries, scored 0 to 100."),
          ],
        },
        {
          title: "Story of the league",
          links: [
            l("Yearbook", `/yearbook/${y}`, "A season on one page."),
            l("Timeline", "/league-history/timeline", "Each season's big moments in order."),
            l("Eras", "/league-history/eras", "League history in chapters."),
            l("Season arcs", "/league-history/arcs", "Comebacks, collapses and Cinderellas."),
            l("Droughts", "/league-history/droughts", "How long everyone has waited for a title."),
            l("Milestones", "/league-history/milestones", "Career marks reached and coming up."),
            l("Achievements", "/league-history/achievements", "Badges earned from real history."),
          ],
        },
      ],
    },
    {
      key: "analytics",
      title: "Analytics",
      href: "/analytics",
      blurb: "Why things happened: luck, drafts, trades, lineups and odds.",
      sections: [
        {
          title: "Start here",
          links: [
            l("Power rankings", `/title-odds/power-rankings/${y}`, "Who is really the best team right now."),
            l("Title odds", "/title-odds/playoff-odds", "Each team's chance to win it all."),
            l("Luck and schedule", `/luck-and-skill/luck/${y}`, "Who won more, or less, than their scores earned."),
            l("Lineup efficiency", `/lineup-center/lineups/${y}`, "How close each team got to its best lineup."),
            l("Charts", `/charts/${y}`, "The season in line charts."),
            l("Time machine", `/time-machine/${y}`, "Standings at the end of any week."),
          ],
        },
        {
          title: "Luck and skill",
          links: [
            l("Skill vs luck", "/luck-and-skill/skill-vs-luck", "Wins earned versus wins handed out by the schedule."),
            l("Clutch index", "/luck-and-skill/clutch", "Who wins the close and big games."),
            l("Consistency", "/luck-and-skill/consistency", "Steady teams and boom-or-bust teams."),
            l("Schedule heatmap", `/luck-and-skill/schedule-heatmap/${y}`, "Every record on every other schedule."),
            l("Scoring inflation", "/inflation", "How scoring changed year to year."),
          ],
        },
        {
          title: "Drafts and moves",
          links: [
            l("Draft lab", `/drafts/draft-lab/${y}`, "Which picks paid off."),
            l("Draft DNA", "/drafts/draft-dna", "How each manager drafts."),
            l("Draft receipts", "/drafts/draft-receipts", "The boldest picks and how they aged."),
            l("Trade ledger", "/trade-center/trades", "Every trade and who won it."),
            l("Trade psychology", "/trade-center/trade-psychology", "Who wins trades and who loses them."),
            l("Waiver value", "/waiver-center/waivers", "The best pickups."),
            l("Waiver instincts", "/waiver-center/waiver-instincts", "Who grabs breakouts first."),
            l("Panic meter", "/waiver-center/panic-meter", "Drops that came back to bite."),
            l("Regret machine", `/lineup-center/regret/${y}`, "Losses a better lineup would have won."),
          ],
        },
        { title: "Deep dives", links: [] },
      ],
    },
    {
      key: "tools",
      title: "Tools",
      href: "/tools",
      blurb: "Try trades, lineups, drafts and what-ifs.",
      sections: [
        {
          title: "Try it yourself",
          links: [
            l("Trade analyzer", "/trade-center/analyzer", "See how a trade changes both lineups."),
            l("Trade history check", "/trade-center/history-check", "How similar trades turned out."),
            l("Lineup lab", `/lineup-center/lineup-lab/${y}`, "Change a past lineup and see if the result flips."),
            l("Draft day", "/drafts/draft-day", "Mock draft against bots, plus keeper help."),
            l("Keeper values", "/drafts/keepers", "Every player's keeper value."),
            l("Playoff scenarios", "/title-odds/scenarios", "Pick winners and see the odds of that path."),
            l("Playoff path", "/title-odds/playoff-path", "What each team needs to win the title."),
            l("What-if scoring", "/tools/scoring", "This season under other scoring rules."),
            l("Parallel league", "/parallel", "Replay history under different rules."),
            l("Compare managers", "/rivalry-center/compare", "Any two managers, side by side."),
          ],
        },
        {
          title: "NFL data",
          links: [
            l("Roster strength", "/rosters", "Every roster by position."),
            l("Waiver radar", "/waiver-center/waiver-radar", "Free agents worth a look."),
            l("Regression radar", "/waiver-center/regression", "Players due to heat up or cool off."),
            l("Defense vs position", "/defense-vs-position", "Which NFL defenses give up points."),
          ],
        },
        {
          title: "Reference",
          links: [l("Glossary", "/glossary", "Every stat explained."), l("Downloads", "/exports", "The data as CSV and JSON."), l("Every page", "/explore", "The whole site in one list.")],
        },
      ],
    },
    {
      key: "fun",
      title: "Just for fun",
      href: "/explore#fun",
      blurb: "Cards, quizzes, replays and keepsakes.",
      sections: [
        {
          title: "Managers",
          links: [
            l("Wrapped", "/wrapped", "Each manager's season as a story."),
            l("Personalities", "/personalities", "Each manager's style, from real habits."),
            l("Manager cards", "/cards", "Collectible cards with rarity tiers."),
            l("Which manager are you?", "/quiz", "A quick quiz."),
            l("Rivalry trailers", "/trailers", "Movie posters for the big matchups."),
          ],
        },
        { title: "Games", links: [] },
        { title: "Watch", links: [] },
        {
          title: "Keepsakes",
          links: [
            l("Keepsake book", "/keepsake", "A printable book of a season."),
            l("Print center", "/print", "Newsletters and champion certificates."),
            l("Season poster", "/poster", "A one-page season infographic."),
            l("Year in review", "/reel", "An auto-playing season slideshow."),
            l("Time capsule", "/time-capsule", "Preseason picks, scored at the end."),
          ],
        },
      ],
    },
  ];

  // File each feature page into its section.
  for (const f of wave3Links(y)) {
    const base = f.href.replace(/\/\d{4}$/, "");
    const [key, sub] = FEATURE_HOME[base] ?? ["analytics", "Deep dives"];
    const g = groups.find((x) => x.key === key)!;
    let sec = g.sections.find((s) => s.title === sub);
    if (!sec) g.sections.push((sec = { title: sub, links: [] }));
    if (!g.sections.some((s) => s.links.some((x) => x.href === f.href))) sec.links.push(l(f.label, f.href, f.blurb));
  }
  return groups.map((g) => {
    const sections = g.sections.filter((s) => s.links.length);
    return { ...g, sections, links: sections.flatMap((s) => s.links) };
  });
}
