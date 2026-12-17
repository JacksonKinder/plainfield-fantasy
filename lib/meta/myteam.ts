// Sitemap links and glossary terms for My team and What's new.
export const links = [
  { group: "This week and app", label: "My team", href: "/me", blurb: "Pick your team once and get your own matchup, injuries and moves." },
  { group: "This week and app", label: "Alerts", href: "/alerts", blurb: "Turn on phone or computer notifications for finals, trades, lineups and more." },
  { group: "This week and app", label: "What's new", href: "/whats-new", blurb: "Final scores, trades, waiver moves and injuries from the last few weeks." },
];

export const terms: [string, string][] = [
  ["Alerts", "Notifications the site sends to a phone or computer that turned them on. Each device picks its own types, quiet hours and whether to hear only about its own team."],
  ["Quiet hours", "A daily window, in your own time zone, when no alerts are sent. Alerts that fall inside it are skipped."],
  ["My team", "The team you pick on this site. It is saved in this browser only, so it is a preference and not a login. It highlights your name, fills the My team page and filters What's new."],
  ["What's new feed", "A list of what happened in the league over the last few weeks, built from the same data as the rest of the site and refreshed when the data is."],
];
