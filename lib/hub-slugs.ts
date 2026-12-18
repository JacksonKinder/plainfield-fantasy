// Which top-nav item lights up for each part of the site, so the nav stays lit while you browse a section.
export const HUB_NAV: Record<string, string[]> = {
  "/history": ["trophy-room", "records", "league-history", "rivalry-center", "rivalries", "yearbook", "players", "greatest-games", "museum"],
  "/analytics": ["luck-and-skill", "title-odds", "drafts", "trade-center", "lineup-center", "waiver-center", "charts", "time-machine", "inflation", "war", "wpa", "comps", "report-card"],
  "/tools": ["parallel", "defense-vs-position", "glossary", "exports", "explore"],
  "/live": ["preview", "recaps", "awards", "projections", "gazette", "forecast", "transactions"],
};
