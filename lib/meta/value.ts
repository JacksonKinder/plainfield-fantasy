// Menu links and glossary terms for wins above replacement and start/sit hit rate. Merged into the sitemap and glossary by the coordinator.
export const links = [
  { group: "Analytics", label: "Wins above replacement", href: "/war", blurb: "How many games each starter won his team over a waiver-wire fill-in." },
  { group: "Analytics", label: "Start/sit hit rate", href: "/lineup-center/start-sit/2026", blurb: "How often each manager started the right player, with the close calls." },
];

export const terms: [string, string][] = [
  [
    "Replacement score",
    "What a fill-in player at a position scores a week. Every player's average over his scoring weeks on league rosters (at least 4) is ranked, and the R-th best is taken. R is 12 times the lineup slots for the position, plus its share of that season's flex starts times 12 times the flex slots (rounded), plus 1. Kickers and defenses use 13.",
  ],
  [
    "WAR (wins above replacement)",
    "Head-to-head wins a starter added over a replacement-level player. Each week he started a regular-season game, his team's score is ranked against the other 11 teams' scores (the share it beats, ties counting half), then ranked again with his points swapped for the replacement score. The drop is that week's WAR, and WAR is the sum. The median game and the playoffs are not counted.",
  ],
  ["WAR per start", "A player's WAR divided by the number of regular-season games he started."],
  [
    "Decision (start/sit)",
    "A starter and a benched player on the same team in the same regular-season week, where the benched player could legally have filled the starter's slot (same position, or a running back, wide receiver or tight end for a flex spot) and scored more than 0. Each pair counts once.",
  ],
  ["Hit rate (start/sit)", "The share of start/sit decisions where the starter scored at least as many points as the benched player."],
  [
    "Close call",
    "A start/sit decision where both players' season averages before that week were within 3 points of each other, each with at least 2 earlier games (weeks with a score other than 0). Guessing would get half right, so 50% is the coin-flip mark.",
  ],
  ["Close-call hit rate", "The share of close calls where the starter scored at least as many points as the benched player."],
];
