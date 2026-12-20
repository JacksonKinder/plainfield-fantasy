// No imports, so the data refresh scripts can load this file with plain Node as well as the site.

/** Thursday night, Sunday and Monday night (Eastern time), plus Saturdays late in the season. */
export function isGameWindow(now = new Date()): boolean {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", weekday: "short", hour: "numeric", hourCycle: "h23", month: "numeric" })
      .formatToParts(now)
      .map((x) => [x.type, x.value]),
  );
  const h = Number(p.hour);
  const m = Number(p.month);
  if (p.weekday === "Thu") return h >= 19;
  if (p.weekday === "Sun") return h >= 9;
  if (p.weekday === "Mon") return h >= 19;
  if (p.weekday === "Sat") return (m === 12 || m === 1) && h >= 13;
  return false;
}
