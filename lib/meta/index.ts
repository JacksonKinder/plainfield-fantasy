// Wave 3 pages: one place that gathers each feature's sitemap links and glossary terms.
// lib/sitemap.ts and the glossary page read from here, so a new feature only edits its own meta file.
import * as bigplays from "./bigplays";
import * as churn from "./churn";
import * as fight from "./fight";
import * as formula from "./formula";
import * as gamelab from "./gamelab";
import * as gazette from "./gazette";
import * as install from "./install";
import * as market from "./market";
import * as matchup from "./matchup";
import * as models from "./models";
import * as museum from "./museum";
import * as myteam from "./myteam";
import * as party from "./party";
import * as projections from "./projections";
import * as stadium from "./stadium";
import * as stock from "./stock";
import * as value from "./value";

type MetaLink = { group: string; label: string; href: string; blurb: string };
const sources: { links: MetaLink[]; terms: [string, string][] }[] = [party, fight, stadium, museum, gazette, value, market, formula, gamelab, matchup, churn, models, stock, projections, install, myteam, bigplays];

// Party modes and immersive places get their own menu group; the new analytics get another.
const PARTY = new Set(["/tournament", "/fight-night", "/stadium", "/museum", "/gazette", "/big-plays", "/replay-vault"]);
// Links that keep the group their own meta file declares (the rest are sorted into the two groups below).
const OWN_GROUP = new Set(["/install", "/projections", "/me", "/whats-new", "/alerts"]);
export const PARTY_GROUP = "Party and places";
export const ADVANCED_GROUP = "Advanced analytics";
export const THIS_WEEK_GROUP = "This week and app";

export function wave3Links(y: number): { group: string; label: string; href: string; blurb: string }[] {
  return sources
    .flatMap((s) => s.links)
    .map((l) => ({
      ...l,
      href: l.href.replace(/\/2026$/, `/${y}`),
      group: OWN_GROUP.has(l.href) ? l.group : PARTY.has(l.href) || l.href.startsWith("/drafts/redraft") ? PARTY_GROUP : ADVANCED_GROUP,
    }));
}

export function wave3Terms(): [string, string][] {
  const seen = new Set<string>();
  return sources
    .flatMap((s) => s.terms)
    .filter(([k]) => {
      const key = k.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}
