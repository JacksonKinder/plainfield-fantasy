// Menu links and glossary terms for the fight batch (Fight night and manager bots in the mock draft).

export const links = [
  { group: "Fun and keepsakes", label: "Fight night", href: "/fight-night", blurb: "Every head-to-head series scored like a boxing match, with a tale of the tape and judges' cards." },
];

export const terms: [string, string][] = [
  ["Fight night", "A page per pair of managers who have played each other, scoring their meetings like a boxing match."],
  ["Tale of the tape", "On Fight night, the side-by-side career numbers for both managers: record, titles, playoff trips, points per week, best week, Elo, seasons, draft reach and head-to-head record."],
  ["Round (fight night)", "One meeting between the two managers, regular season or playoffs, scored 10-9 to the winner, 10-8 after a knockout and 10-10 for a tie."],
  ["Knockout", "On Fight night, a meeting won by 40 points or more. The loser's round score drops to 8."],
  ["Split decision", "On Fight night, a meeting won by under 5 points. As a verdict, two judges pick one manager and the third picks the other."],
  ["Decision", "On Fight night, a meeting won by 5 to just under 40 points."],
  ["Judges' cards", "The three scores that decide a Fight night bout: rounds won, total points across meetings, and playoff meetings won (a draw when they never met in the playoffs)."],
  ["Unanimous decision", "A Fight night verdict where all three judges pick the same manager."],
  ["Majority decision", "A Fight night verdict where two judges pick the same manager and the third scores a draw."],
  ["Draw (fight night)", "A Fight night verdict when no manager wins two judges' cards, such as one card each and one draw."],
  ["Card total", "The sum of a manager's 10-point round scores in a Fight night bout. It is shown for fun; the judges decide the verdict."],
  ["Marquee bouts", "The Fight night headliners: the 3 pairs with the most meetings, the 3 with the closest records and the 3 with the highest rivalry heat."],
  [
    "Manager bots",
    "In the mock draft's Real managers mode, the other seats are bots that draft like this season's managers. Each one picks from the 8 best players left by ADP, weighted toward the positions that manager has taken in that part of past drafts, and follows its usual first-QB and first-TE rounds. Managers with fewer than 2 drafts draft like generic bots.",
  ],
  ["Generic bots", "The mock draft's default bots. Each takes one of the 4 best players left by ADP, weighted 55%, 25%, 13% and 7%, with limits on QBs, TEs and defenses."],
  ["Draft board", "The grid in the mock draft with one column per manager and one row per round, showing who took whom."],
];
