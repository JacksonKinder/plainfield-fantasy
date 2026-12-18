// Which top-nav item each analysis hub belongs under, so the nav stays lit while you browse a hub.
export const HUB_NAV: Record<string, string[]> = {
  "/records": ["league-history"],
  "/teams": ["rivalry-center"],
  "/analytics": ["luck-and-skill", "title-odds", "drafts", "trade-center", "lineup-center", "waiver-center"],
};
