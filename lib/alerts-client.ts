// Settings shared by the alerts page. Safe for the browser: nothing here is secret.

/** The alerts edge function's public address. Empty until the Supabase project exists; the page then says alerts are not on yet. */
export const ALERTS_API = "https://ejhsivpivizilkipexfq.supabase.co/functions/v1/alerts/api";

/** Most players one device can watch; the sender enforces the same number. */
export const MAX_WATCH = 25;

export const ALERT_CATEGORIES: { id: string; label: string; note: string; needsTeam?: boolean }[] = [
  { id: "finals", label: "Matchup finals", note: "When every NFL game of the week is over: your result, the high score and the closest game." },
  { id: "close", label: "Close games late", note: "A matchup within 10 points once every starter's game has kicked off." },
  { id: "moves", label: "Trades and waiver claims", note: "As soon as Sleeper finishes them." },
  { id: "lineup", label: "Lineup reminders", note: "Your own lineup only: an empty spot, a bye or a starter listed out, on game days at 11:40 am Eastern.", needsTeam: true },
  { id: "playoffs", label: "Playoff clinches and eliminations", note: "When a team locks up a spot or can no longer get in." },
  { id: "champion", label: "Champion crowned", note: "The moment the final is decided." },
  { id: "records", label: "League records broken", note: "Highest score, lowest score or biggest win in league history." },
  { id: "recap", label: "Recap ready", note: "When the week's recap, awards and gazette are on the site." },
  { id: "points", label: "Points scored by your players", note: "Your starters only, while their games are on. Updates are batched, at most one every 3 minutes, so a big play is the only thing that skips the wait. Turn this off if it is too much.", needsTeam: true },
  { id: "bigplay", label: "Big plays", note: "A starter on any team adds a touchdown-sized jump in one update: 10 points for most players, 12 for a quarterback, 8 for a defense, 6 for a kicker. Sleeper only gives points, not the play." },
  { id: "injury", label: "Injury updates", note: "When a player on your roster is newly listed out, questionable or back from the report. Checked once a day, so game-day injuries are not included.", needsTeam: true },
  { id: "swing", label: "Lead changes and win chances", note: "Your own matchup: when the lead changes hands, and when you become the favorite or the underdog. The win chance is a rough guess from the score and who still has games to play, not a projection.", needsTeam: true },
  { id: "opponent", label: "Your opponent's touchdowns", note: "When a starter on the team you are playing adds 6 or more points in one update.", needsTeam: true },
  { id: "watch", label: "Watch list", note: "New points and injury news for the players you pick below, on any team in the league. Works without picking a team." },
];
