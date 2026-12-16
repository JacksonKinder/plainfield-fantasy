import { rawSnapshot } from "@/lib/analytics";
import { getModel } from "@/lib/league";

export const dynamic = "force-static";

const ymd = (d: Date) => d.toISOString().slice(0, 10).replace(/-/g, "");

export function GET() {
  const cur = getModel().current;
  const start = new Date(`${rawSnapshot().state?.season_start_date ?? `${cur.year}-09-09`}T00:00:00Z`);
  const weekDate = (w: number, offset = 0) => new Date(start.getTime() + ((w - 1) * 7 + offset) * 86400000);
  const events = [
    ["Trade deadline day (end of week 12)", weekDate(12, 6)],
    [`Playoffs begin (week ${cur.playoffStart})`, weekDate(cur.playoffStart)],
    ["Semifinals (week 16)", weekDate(cur.playoffStart + 1)],
    ["Championship week (week 17)", weekDate(cur.playoffStart + 2)],
  ] as const;
  const body = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Plainfield Fantasy//EN",
    ...events.flatMap(([title, d], i) => [
      "BEGIN:VEVENT",
      `UID:plainfield-${cur.year}-${i}@plainfield-fantasy`,
      `DTSTAMP:${ymd(new Date())}T000000Z`,
      `DTSTART;VALUE=DATE:${ymd(d)}`,
      `SUMMARY:${title}`,
      "END:VEVENT",
    ]),
    "END:VCALENDAR",
  ].join("\r\n");
  return new Response(body, { headers: { "Content-Type": "text/calendar; charset=utf-8" } });
}
