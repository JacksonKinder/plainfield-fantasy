// Museum entries for the site map and the glossary. No imports, so menus and search can read it cheaply.
export const links = [
  { group: "History", label: "Museum", href: "/museum", blurb: "One exhibit hall per season, with the artifacts that defined it." },
];

/** Every artifact and the rule that picks it, in the order the plaques hang. The museum pages print these in their plain English boxes. */
export const artifactRules: [string, string][] = [
  [
    "The champion's trophy",
    "The champion's road to the title: every winners bracket game they played, with the score, and a note when they had a first-round bye.",
  ],
  [
    "The record week",
    "The highest score by one team in one game that season. Regular-season and playoff games count. Consolation games, third and fifth place games, and any week still being played do not.",
  ],
  [
    "The heist",
    "The two-team trade with the biggest edge that season. The edge is what the winning side's new players scored minus what the other side's new players scored, from the trade week to the end of the season, bench points included.",
  ],
  [
    "The steal",
    "The draft pick with the most draft value: the player's regular-season points minus the average of the picks made within 6 spots of that pick, before or after.",
  ],
  [
    "The waiver find",
    "The waiver or free-agent pickup who scored the most points in the new team's starting lineup, from the week of the add until the player left that roster or the season ended.",
  ],
  ["The heartbreak", "The loss by the smallest margin that season, in a regular-season or playoff game. Ties are not losses."],
  [
    "The comeback",
    "The playoff team that sat lowest in the standings after week 4, if it was outside the playoff spots then. When a season has both a comeback and a collapse, the comeback hangs.",
  ],
  ["The collapse", "The team that missed the playoffs from the highest spot after week 4, if it was in the top 3 then. It hangs only when the season has no comeback."],
  [
    "The standings wall",
    "Every team in order of final place: the playoff teams by where they finished in the bracket, then the rest by regular-season record, with points for breaking ties. While a season is still being played, it shows regular-season order.",
  ],
];

export const terms: [string, string][] = [
  ["Museum hall", "One page per season in the museum, with that season's artifacts on plaques."],
  [
    "Headline artifact",
    "The artifact on a hall's door: the one that ranks best against the same artifact in the other halls (the highest score, trade edge, draft value or pickup points, or the smallest losing margin). A tie goes to the plaque that hangs first.",
  ],
  [
    "Still being curated",
    "A hall for a season still being played. It shows the artifacts that exist so far. The trophy and the final standings arrive when the season ends, and the other numbers can still change.",
  ],
  ...artifactRules,
];
