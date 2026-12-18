// Menu links and glossary terms for the title formula and round value pages. Merged into the sitemap and glossary by the coordinator.
export const links = [
  { group: "Analytics", label: "Title formula", href: "/title-odds/title-formula", blurb: "How champions and playoff teams built their lineups, rosters and drafts, and the 5 traits that separate them from the rest." },
  { group: "Analytics", label: "Round value", href: "/drafts/round-value", blurb: "What each draft round returns at QB, RB, WR and TE: points per game, hit rate and the best value round." },
];

export const terms: [string, string][] = [
  ["Slot share", "The part of a team's regular-season starting points that came from one lineup slot group: QB, the RB slots, the WR slots, TE, FLEX, K or DEF. The shares add up to 100%."],
  ["FLEX fill", "Which positions a team put in its FLEX slots in the regular season: the share of filled FLEX starts that went to an RB, a WR or a TE."],
  ["Star power", "The share of a team's regular-season starting points that came from its 3 best scorers, counting only the points each scored while in that team's starting lineup."],
  ["Depth", "Bench points per week: the regular-season points scored by a team's rostered players who were not in the starting lineup, divided by the weeks played."],
  ["Draft shape", "How many RBs, WRs, QBs and TEs a team took in rounds 1 to 3 of that season's draft."],
  [
    "Standardized difference",
    "The gap between the average for playoff teams and the average for everyone else, divided by the standard deviation across all teams. A value of 0.5 means the two groups sit half a typical spread apart. Plus means playoff teams have more of it.",
  ],
  [
    "Points per game (round value)",
    "A drafted player's regular-season points while on any league roster, divided by his games. A game is a regular-season week on a league roster in which he scored anything; a week with exactly 0 is treated as a bye or a week he did not play. Fewer than 2 games counts as 0.",
  ],
  [
    "Hit rate (round value)",
    "The share of picks that became hits. A hit is a drafted player who finished in the top 12 at QB or TE, or the top 24 at RB or WR, by total regular-season points among all players drafted at his position that season.",
  ],
  [
    "Round value",
    "What a draft round returns at one position: the average points per game and the hit rate of every player taken at that position in that round. The best value round is the round with the highest average points per game among rounds with at least 3 picks at the position, pooled over 2022 to 2025.",
  ],
];
