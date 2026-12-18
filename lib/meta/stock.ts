// Sitemap links and glossary terms for roster stock and historical comps.
export const links = [
  { group: "Analytics", label: "Roster stock", href: "/lineup-center/roster-stock/2026", blurb: "Each team's lineup strength week by week, with every trade and pickup marked." },
  { group: "Analytics", label: "Historical comps", href: "/comps", blurb: "The past team-seasons each current team looks most like, and how they finished." },
];

export const terms: [string, string][] = [
  ["Lineup strength", "What a team's best possible lineup should score in a week, valuing each player at his points per game on league rosters in that season's earlier weeks (weeks above 0 only), or last season's if he has none yet. It never looks at the week itself or later."],
  ["Strength jump", "The change in lineup strength from one game week to the next, shown with the trades, pickups and drops that took effect in between."],
  ["Form", "A team's average score over the last 4 weeks of the regular season."],
  ["Z-score (within season)", "How far a number sits from that season's average, in standard deviations. 0 is average, +1 is one standard deviation above."],
  ["Comp", "A past team-season (2022 to 2025) whose regular-season profile is closest to a current team's: all-play win rate, win rate, points per week, weekly swings, form and rank, each weighted the same."],
  ["Match score", "How close a comp is: 100 minus 25 times the profile distance, rounded and never below 0."],
  ["Comp outlook", "Among a team's 10 closest past team-seasons, the share that won the title, the share that reached the final, and their average finish (playoff place, or regular-season rank for teams that missed)."],
];
