// Menu links and glossary terms for the fight batch (Fight night and manager bots in the mock draft).

export const links: { group: string; label: string; href: string; blurb: string }[] = [];

export const terms: [string, string][] = [
  [
    "Manager bots",
    "In the mock draft's Real managers mode, the other seats are bots that draft like this season's managers. Each one picks from the 8 best players left by ADP, weighted toward the positions that manager has taken in that part of past drafts, and follows its usual first-QB and first-TE rounds. Managers with fewer than 2 drafts draft like generic bots.",
  ],
  ["Generic bots", "The mock draft's default bots. Each takes one of the 4 best players left by ADP, weighted 55%, 25%, 13% and 7%, with limits on QBs, TEs and defenses."],
  ["Draft board", "The grid in the mock draft with one column per manager and one row per round, showing who took whom."],
];
