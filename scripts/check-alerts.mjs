// Asks the alerts function when its every-30-second check last ran. Exit 0: within the last MAX_MIN minutes. Exit 1: not, or the
// function could not be reached (for example, Supabase paused the free project). The refresh workflow turns exit 1 into a GitHub issue,
// which GitHub emails to the owner. Run by hand: node scripts/check-alerts.mjs
import path from "node:path";
import { fileURLToPath } from "node:url";

const API = "https://ejhsivpivizilkipexfq.supabase.co/functions/v1/alerts/api";
const ORIGIN = "https://www.plainfieldfantasy.link"; // the function only answers the site's own origins
export const MAX_MIN = 10;

/** Whole minutes since the last check, or null when there is no readable time. */
export function minutesSince(lastTick, now = Date.now()) {
  const t = Date.parse(lastTick ?? "");
  return Number.isFinite(t) ? Math.floor((now - t) / 60_000) : null;
}

async function main() {
  let last = null;
  try {
    const r = await fetch(API, {
      method: "POST",
      headers: { origin: ORIGIN, "content-type": "application/json" },
      body: JSON.stringify({ action: "status" }),
      signal: AbortSignal.timeout(20_000),
    });
    if (r.ok) last = (await r.json()).lastTick ?? null;
    else console.log(`The alerts function answered ${r.status}.`);
  } catch (e) {
    console.log(`The alerts function could not be reached: ${e.message}`);
  }
  const min = minutesSince(last);
  if (min !== null && min <= MAX_MIN) {
    console.log(`Alerts last ran ${min} minute(s) ago.`);
    return;
  }
  console.log(min === null ? "No time for the last alerts check." : `Alerts last ran ${min} minutes ago.`);
  process.exitCode = 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
