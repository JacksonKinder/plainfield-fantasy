// Settings shared by the alerts page. Safe for the browser: nothing here is secret.

/** The alerts edge function's public address. Empty until the Supabase project exists; the page then says alerts are not on yet. */
export const ALERTS_API = "https://ejhsivpivizilkipexfq.supabase.co/functions/v1/alerts/api";

export const ALERT_CATEGORIES: { id: string; label: string; note: string; needsTeam?: boolean }[] = [
  { id: "finals", label: "Matchup finals", note: "When every NFL game of the week is over: your result, the high score and the closest game." },
  { id: "close", label: "Close games late", note: "A matchup within 10 points once every starter's game has kicked off." },
  { id: "moves", label: "Trades and waiver claims", note: "As soon as Sleeper finishes them." },
  { id: "lineup", label: "Lineup reminders", note: "Your own lineup only: an empty spot, a bye or a starter listed out, on game days at 11:40 am Eastern.", needsTeam: true },
  { id: "playoffs", label: "Playoff clinches and eliminations", note: "When a team locks up a spot or can no longer get in." },
  { id: "champion", label: "Champion crowned", note: "The moment the final is decided." },
  { id: "records", label: "League records broken", note: "Highest score, lowest score or biggest win in league history." },
  { id: "recap", label: "Recap ready", note: "When the week's recap, awards and gazette are on the site." },
];
