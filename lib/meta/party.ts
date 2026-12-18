// Sitemap links and glossary terms for the party-mode pages (folded into lib/sitemap.ts and the glossary).
export const links = [
  { group: "Fun and keepsakes", label: "All-time tournament", href: "/tournament", blurb: "Every team-season in one bracket, played with real weekly scores." },
  { group: "Analytics", label: "Re-draft", href: "/drafts/redraft/2026", blurb: "Every draft redone with hindsight: where each pick should have gone." },
];

export const terms: [string, string][] = [
  ["All-time tournament", "A 64-spot bracket of every team-season. In each game both teams pull one of their own real weekly scores at random, adjusted for that year's scoring, and the higher one wins."],
  ["Tournament seed", "A team-season's rank in the all-time tournament by adjusted points a week. Seeds 1 to 4 get a first-round bye."],
  ["Replacement level", "The season total of the first player at a position who would not have started in a full league, such as the 13th best QB. It is the bar a player has to clear to add value."],
  ["Hindsight value", "A drafted player's regular-season points while on a league roster, minus replacement level at his position."],
  ["Should have gone / gap", "A player's spot when the draft pool is sorted by hindsight value, and his real pick minus that spot. A big positive gap is a steal, a big negative one a bust."],
  ["Re-drafted team", "What each manager would have taken from their real draft slots if everyone picked the best hindsight value left, with at most 2 QBs, 2 TEs, 1 K and 1 DEF."],
];
