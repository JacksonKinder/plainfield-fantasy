// One list of every page in the "More" menu, the Explore hub and search, so they never drift apart.
// Wave 3 pages come from lib/meta/* through wave3Links().
import { wave3Links, PARTY_GROUP, ADVANCED_GROUP, THIS_WEEK_GROUP } from "./meta";

export type SiteLink = { label: string; href: string; blurb: string };
export type SiteGroup = { title: string; links: SiteLink[] };

export function siteGroups(y: number): SiteGroup[] {
  const extra = wave3Links(y);
  const pick = (group: string) => extra.filter((l) => l.group === group).map(({ label, href, blurb }) => ({ label, href, blurb }));
  return [
    {
      title: "History",
      links: [
        { label: "Best ever", href: "/league-history/best-ever", blurb: "The top seasons, weeks and players in league history." },
        { label: "GOAT ranking", href: "/league-history/goat", blurb: "Every manager ranked on a points system for titles and wins." },
        { label: "Hall of fame", href: "/league-history/hall-of-fame", blurb: "Induction classes with speeches written from career numbers." },
        { label: "Eras", href: "/league-history/eras", blurb: "League history split into chapters by who ran the league." },
        { label: "Season arcs", href: "/league-history/arcs", blurb: "Comebacks, collapses and Cinderellas found in the weekly standings." },
        { label: "Greatest games", href: "/greatest-games", blurb: "The 25 most dramatic games ever, each with a replay card." },
        { label: "Droughts", href: "/league-history/droughts", blurb: "How long everyone has waited for a title, and the near misses." },
        { label: "Rivalry heat", href: "/rivalry-center/rivalry-heat", blurb: "Every rivalry scored 0 to 100, with a map of the hottest." },
        { label: "Rivalries", href: "/rivalry-center/rivalries", blurb: "Head-to-head records for every pair of managers." },
        { label: "Timeline", href: "/league-history/timeline", blurb: "Every season's big moments in order." },
        { label: "Milestones", href: "/league-history/milestones", blurb: "Career marks reached and coming up." },
        { label: "Achievements", href: "/league-history/achievements", blurb: "Badges handed out automatically from league history." },
        { label: "Hall of shame", href: "/league-history/hall-of-shame", blurb: "The worst weeks, losses and decisions on record." },
        { label: "Yearbook", href: `/yearbook/${y}`, blurb: "A season on one page." },
        { label: "Wrapped", href: "/wrapped", blurb: "Each manager's season, Spotify Wrapped style." },
        { label: "Players", href: "/players", blurb: "Every player who has been on a league roster." },
      ],
    },
    {
      title: "Analytics",
      links: [
        { label: "Power rankings", href: `/title-odds/power-rankings/${y}`, blurb: "Who is really the best team right now." },
        { label: "Title odds", href: "/title-odds/playoff-odds", blurb: "The bracket simulated 20,000 times." },
        { label: "Clutch index", href: "/luck-and-skill/clutch", blurb: "Who wins the close and high-stakes games, and who does not." },
        { label: "Skill vs luck", href: "/luck-and-skill/skill-vs-luck", blurb: "Wins earned versus wins gifted by the schedule." },
        { label: "Consistency", href: "/luck-and-skill/consistency", blurb: "Floors, ceilings, boom weeks and bust weeks." },
        { label: "Scoring inflation", href: "/inflation", blurb: "How scoring changed each year, with era-adjusted scores." },
        { label: "Luck and schedule", href: `/luck-and-skill/luck/${y}`, blurb: "Luck and what records would look like on other schedules." },
        { label: "Schedule heatmap", href: `/luck-and-skill/schedule-heatmap/${y}`, blurb: "Every team's record on every other team's schedule." },
        { label: "Lineup efficiency", href: `/lineup-center/lineups/${y}`, blurb: "How close each manager got to the best possible lineup." },
        { label: "Regret machine", href: `/lineup-center/regret/${y}`, blurb: "Losses that a better lineup would have won." },
        { label: "Draft lab", href: `/drafts/draft-lab/${y}`, blurb: "Draft value pick by pick." },
        { label: "Draft DNA", href: "/drafts/draft-dna", blurb: "Each manager's drafting fingerprint and draft twin." },
        { label: "Draft receipts", href: "/drafts/draft-receipts", blurb: "The boldest picks and how they aged." },
        { label: "Trade ledger", href: "/trade-center/trades", blurb: "Every trade and who won it." },
        { label: "Trade psychology", href: "/trade-center/trade-psychology", blurb: "Sharks, suckers and the trade network." },
        { label: "Waiver value", href: "/waiver-center/waivers", blurb: "The best waiver pickups." },
        { label: "Waiver instincts", href: "/waiver-center/waiver-instincts", blurb: "Who grabs breakouts first and who misses them." },
        { label: "Panic meter", href: "/waiver-center/panic-meter", blurb: "Drops that boomed and starters held too long." },
        { label: "Charts", href: `/charts/${y}`, blurb: "Season charts." },
        { label: "Time machine", href: `/time-machine/${y}`, blurb: "Standings at the end of any week." },
      ],
    },
    { title: PARTY_GROUP, links: pick(PARTY_GROUP) },
    { title: ADVANCED_GROUP, links: pick(ADVANCED_GROUP) },
    { title: THIS_WEEK_GROUP, links: pick(THIS_WEEK_GROUP) },
    {
      title: "NFL and tools",
      links: [
        { label: "Lineup lab", href: `/lineup-center/lineup-lab/${y}`, blurb: "Change any past lineup and see if the result flips." },
        { label: "Parallel league", href: "/parallel", blurb: "Replay history under different rules and crown new champions." },
        { label: "Playoff path", href: "/title-odds/playoff-path", blurb: "What each team needs to win the title." },
        { label: "Trade analyzer", href: "/trade-center/analyzer", blurb: "Weigh a trade idea." },
        { label: "Trade history check", href: "/trade-center/history-check", blurb: "How similar past trades turned out." },
        { label: "Draft day", href: "/drafts/draft-day", blurb: "Mock draft and keeper helper." },
        { label: "Keeper values", href: "/drafts/keepers", blurb: "Every rostered player's keeper value." },
        { label: "Regression radar", href: "/waiver-center/regression", blurb: "Players due to heat up or cool off." },
        { label: "Waiver radar", href: "/waiver-center/waiver-radar", blurb: "Free agents worth a look." },
        { label: "Roster strength", href: "/rosters", blurb: "Every roster by position." },
        { label: "Defense vs position", href: "/defense-vs-position", blurb: "Which NFL defenses give up points." },
        { label: "Matchup previews", href: "/preview", blurb: "This week's games, previewed." },
        { label: "Transactions", href: `/transactions/${y}`, blurb: "Every add, drop and trade." },
        { label: "TV mode", href: "/tv", blurb: "A big-screen view for game day." },
        { label: "Downloads", href: "/exports", blurb: "The data as CSV and JSON." },
        { label: "Glossary", href: "/glossary", blurb: "Every stat explained." },
      ],
    },
    {
      title: "Fun and keepsakes",
      links: [
        { label: "Explore everything", href: "/explore", blurb: "Every page on the site in one place." },
        { label: "Personalities", href: "/personalities", blurb: "Each manager's archetype, from real habits." },
        { label: "Manager cards", href: "/cards", blurb: "Collectible cards with rarity tiers." },
        { label: "Which manager are you?", href: "/quiz", blurb: "A quick quiz that matches your style to a manager." },
        { label: "Weekly awards", href: `/awards/${y}`, blurb: "Choke of the week, bench blunders and more." },
        { label: "Rivalry trailers", href: "/trailers", blurb: "Movie posters for the big matchups." },
        { label: "Forecast", href: "/forecast", blurb: "A fantasy weather report for the week." },
        { label: "Keepsake book", href: "/keepsake", blurb: "A printable book of a whole season." },
        { label: "Print center", href: "/print", blurb: "Weekly newsletters and champion certificates." },
        { label: "Season poster", href: "/poster", blurb: "A one-page season infographic." },
        { label: "Year in review", href: "/reel", blurb: "An auto-playing slideshow of the season." },
        { label: "Time capsule", href: "/time-capsule", blurb: "Preseason picks, scored when the season ends." },
      ],
    },
  ];
}
