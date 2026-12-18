// Sitemap links and glossary terms for the jinx index and the hot hand test.
export const links = [
  { group: "Analytics", label: "Jinx index", href: "/luck-and-skill/jinx", blurb: "Do opponents play up against you? Plus every buzzsaw loss." },
  { group: "Analytics", label: "Hot hand test", href: "/luck-and-skill/hot-hand", blurb: "Does a big week predict another one? Tested against shuffled seasons." },
];

export const terms: [string, string][] = [
  ["Jinx index", "How far above their own season average your opponents scored against you, on average. Positive means opponents play up against you."],
  ["Buzzsaw loss", "A loss where your score was top 4 in the league that week and your opponent beat their own average by 20 or more."],
  ["Lucky dodge", "A win with a bottom 4 score that week against an opponent who fell 20 or more below their own average."],
  ["Shuffle test", "Rerunning a stat thousands of times with the order of weeks or opponents shuffled. If the real number beats almost every shuffled one, chance is a poor explanation."],
  ["Chance did as well", "The share of shuffled runs that matched or beat the real result. Under 5% is strong evidence; around 50% means no pattern."],
  ["Hot hand", "The idea that a good week makes the next one more likely to be good. Tested here for teams, win streaks and players."],
  ["Week-to-week correlation", "How much a team's score above or below its average carries into the next week. 0 means no carryover, positive means runs, negative means bounce-backs."],
];
