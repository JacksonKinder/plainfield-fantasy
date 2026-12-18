// Menu links and glossary terms for the trade market index and the trade deadline report. Merged into the sitemap and glossary by the coordinator.
export const links = [
  { group: "Analytics", label: "Trade market index", href: "/trade-center/trade-market", blurb: "What the league pays for each position in a trade, and what buyers got back." },
  { group: "Analytics", label: "Trade deadline report", href: "/trade-center/trade-deadline/2026", blurb: "Who bought and who sold at each trade deadline, and how it worked out." },
];

export const terms: [string, string][] = [
  [
    "Price (trade market)",
    "A traded player's points per game on any league roster that season, in the weeks before the trade week. A game is a week on a league roster with a score other than 0, so byes and weeks he sat out do not count. He needs 2 or more games to have a price.",
  ],
  ["Unpriced player", "A traded player with fewer than 2 games before the trade week. He is left out of every price sum and ratio."],
  ["Paid and got", "For one team in a trade, paid is the sum of the prices of the players it gave and got is the sum of the prices of the players it received."],
  ["Price ratio", "Paid divided by got for one team in a trade. It only exists when the team gave and received at least one priced player. Above 1 means the team paid more price than it received."],
  ["Headline position", "The position of the highest-priced player a team received in a trade."],
  [
    "Trade market index",
    "For one position, the median price ratio of every trade side whose headline position is that position. 1.00 means a fair swap, above 1 means the league pays a premium for the position, below 1 a discount.",
  ],
  [
    "Hindsight return",
    "A traded player's points per game on league rosters from the trade week to the end of that regular season. A player who never scored again counts as 0.",
  ],
  ["Return on price", "The hindsight return of the priced players a team received in a trade divided by what it got. Above 1 means they scored more after the trade than before it."],
  [
    "Deadline window",
    "The 4 weeks up to and including a season's trade deadline week: weeks 8 to 11 from 2022 to 2024, when the deadline was week 11, and weeks 9 to 12 from 2025 on, when it was week 12.",
  ],
  ["Deadline net", "The price of every player a team received in deadline-window trades minus the price of every player it gave, in points per game."],
  ["Buyer", "A team whose deadline net was +3 points per game or more."],
  ["Seller", "A team whose deadline net was -3 points per game or less."],
  ["Holder", "A team whose deadline net was between -3 and +3 points per game, including every team that did not trade in the deadline window."],
  ["Contender and pretender", "At the trade deadline, a contender was in the top 6 (the playoff spots) of the standings after the week before the deadline. Everyone else was a pretender."],
  ["Scoring change after the deadline", "A team's points per game from the week after the trade deadline to the end of the regular season, minus its points per game from week 1 through the deadline week."],
];
