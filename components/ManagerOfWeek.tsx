import Link from "next/link";
import { getModel, manager, teamIn } from "@/lib/league";
import { weeklyStories } from "@/lib/stories";
import { Chip, Section } from "@/components/ui";

/** Home-page spotlight on the latest finished week: top team, top player and the biggest lineup mistake, from the weekly recap awards. */
export function ManagerOfWeek() {
  const year = getModel().current.year;
  const w = weeklyStories(year).find((s) => s.awards.some((a) => a.title === "Team of the week"));
  if (!w) return null;
  const pick = (t: string) => w.awards.find((a) => a.title === t);
  const team = pick("Team of the week")!;
  const star = pick("Player of the week");
  const regret = pick("Lineup regret");
  const name = teamIn(year, team.who)?.teamName ?? manager(team.who).name;
  return (
    <Section title="Manager of the week">
      <div className="rounded-lg border border-bulb/40 bg-pitch p-5">
        <p className="text-sm font-semibold uppercase tracking-wide text-bulb">Week {w.week} · {w.label}</p>
        <p className="display mt-1 text-4xl sm:text-5xl">{name}</p>
        <p className="mt-1 text-fog">
          <Chip id={team.who} /> · {team.text}
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {star && (
            <div className="rounded-md border border-chalk/10 bg-turf/50 p-3">
              <p className="text-sm font-semibold text-bulb">Player of the week</p>
              <p className="mt-1"><Chip id={star.who} /></p>
              <p className="mt-1 text-sm text-fog">{star.text}</p>
            </div>
          )}
          {regret && (
            <div className="rounded-md border border-chalk/10 bg-turf/50 p-3">
              <p className="text-sm font-semibold text-bulb">Lineup regret</p>
              <p className="mt-1"><Chip id={regret.who} /></p>
              <p className="mt-1 text-sm text-fog">{regret.text}</p>
            </div>
          )}
        </div>
        <p className="mt-3 text-sm">
          <Link href={`/recaps/${year}`} className="text-bulb underline">Read the full week {w.week} recap</Link>
        </p>
      </div>
    </Section>
  );
}
