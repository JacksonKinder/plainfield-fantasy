// Menu link and glossary terms for the Plainfield Gazette. Merged into the sitemap and glossary by the coordinator.
export const links = [
  { group: "Fun and keepsakes", label: "The Plainfield Gazette", href: "/gazette", blurb: "A newspaper front page for every week, from the real scores and moves." },
];

export const terms: [string, string][] = [
  [
    "Gazette lead story",
    "The top story on a Gazette front page. It is the championship game if one was played that week, then a playoff game that knocked a team out (the closest one), then the biggest upset where the winner's pre-week win chance was under 35%, and otherwise the week's high score.",
  ],
  [
    "Pre-week win chance",
    "The win chance a team had before a week was played, from a model that only reads regular season scores up to the week before. Expected score is half season average and half last-six-games average, the spread is the weekly swing (at least 18 points), and a team needs 3 weeks of scores to get one.",
  ],
  ["Upset (Gazette)", "A win by a team whose pre-week win chance was under 35%. The biggest upset is the one with the lowest chance."],
  ["Box scores", "Every game that counts in a week, winner in bold, plus the median game results from 2023 on. Consolation and placement games are left out."],
  ["Classifieds", "The Gazette's list of every player added that week by waiver claim or free-agent pickup, with the waiver bid when a claim had one. Commissioner moves are left out."],
  ["Obituaries", "The Gazette's list of every player dropped that week in a waiver or free-agent move, with the team that cut him and his tenure there."],
  ["Tenure", "How long a dropped player lasted: the weeks in a row he sat on that team's weekly roster up to the drop, and every point he scored in those weeks, started or benched."],
  ["Business", "The Gazette's list of every completed trade that week and what each team received."],
  [
    "Weather",
    "The Gazette's forecast for next week's games, using the favorite's win chance from scores through this week. 50 to 54% is fog, anyone's game. 55 to 69% is partly cloudy. 70 to 84% is sunny. 85% and up is a heat wave. No weather after a season's last week.",
  ],
];
