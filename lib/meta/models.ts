// Sitemap links and glossary terms for win probability added and the model report card.
export const links = [
  { group: "Analytics", label: "Win probability added", href: "/wpa/2026", blurb: "Which starters actually swung games: every starter's effect on his team's win chance." },
  { group: "Analytics", label: "Model report card", href: "/report-card", blurb: "The site's win chances and title odds, backtested against what really happened." },
];

export const terms: [string, string][] = [
  ["WPA", "Win probability added. How much a starter's score moved his own team's win chance when it was revealed, averaged over 200 random reveal orders."],
  ["Pregame chance", "A team's win chance before any starter's score is revealed, from every starter's expected score and position spread."],
  ["Expected score", "A starter's average on league rosters in the season's earlier weeks (2 or more), or else the average of starters at his position in those weeks."],
  ["Brier score", "The average squared gap between a predicted chance and what happened (1 win, 0 loss, 0.5 tie). Lower is better; a coin flip scores 0.25."],
  ["Log loss", "The average of minus the log of the chance given to what actually happened. It punishes confident misses hardest; a coin flip scores 0.693."],
  ["Calibration", "Whether favorites given a chance win about that often. Favorites are grouped in 10-point bands from 50% to 100% and compared with their real win rate."],
  ["Brier skill score", "1 minus the Brier score divided by 0.25. Above 0 beats a coin flip. Grades: A 0.20 or more, B 0.12, C 0.06, D 0, F below 0."],
];
