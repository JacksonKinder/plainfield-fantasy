import Link from "next/link";
import { getModel, teamIn, manager } from "@/lib/league";
import { careers } from "@/lib/stats";
import { f1, rec } from "@/lib/format";
import { Chip, Plain, PageTitle, Section } from "@/components/ui";
import { LeagueBanner } from "@/components/LeagueBanner";
import { Trophy } from "@/components/Trophy";
import { Confetti } from "@/components/Confetti";

export const metadata = { title: "Trophy room" };

export default function TrophyRoom() {
  const m = getModel();
  const seasons = [...m.seasons].reverse();
  const board = careers().filter((c) => c.titles || c.runnerUps);
  return (
    <>
      {seasons[0]?.champion && <Confetti />}
      <PageTitle title="Trophy room" sub="Every champion in league history." />
      <LeagueBanner />
      <Plain>
        <p>
          This page is the league&apos;s history book. Each card shows who won the title that year, who they beat in the final, and who finished
          third. A title means winning the championship game at the end of the playoffs. The regular-season leader does not get a trophy.
        </p>
      </Plain>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {seasons.map((s) => {
          const champ = s.champion;
          const ct = champ ? teamIn(s.year, champ) : null;
          return (
            <article key={s.year} className="tilt trophy-card relative rounded-lg border border-chalk/10 bg-pitch p-5">
              {champ && ct && <Trophy className="absolute right-4 top-4 h-14 w-14" />}
              <p className="display num text-5xl text-bulb">{s.year}</p>
              {champ && ct ? (
                <>
                  <p className="display mt-2 text-3xl">{ct.teamName}</p>
                  <p className="mt-1 text-fog">
                    <Chip id={champ} /> · {rec(ct.wins, ct.losses, ct.ties)} · {f1(ct.pf)} points
                  </p>
                  <p className="mt-3 text-sm text-fog">
                    Runner-up:{" "}
                    {s.runnerUp ? (
                      <>
                        {teamIn(s.year, s.runnerUp)?.teamName} (<Chip id={s.runnerUp} />)
                      </>
                    ) : (
                      "-"
                    )}
                  </p>
                  <p className="text-sm text-fog">Third: {s.third ? <Chip id={s.third} /> : "-"}</p>
                </>
              ) : (
                <p className="mt-2 text-lg text-fog">Playoffs in progress. The champion will be crowned here.</p>
              )}
            </article>
          );
        })}
      </div>

      <Section title="Title count">
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {board.map((c) => (
            <li key={c.id} className="flex items-center justify-between rounded-md border border-chalk/10 bg-pitch/60 px-4 py-3">
              <Link href={`/teams/${encodeURIComponent(c.id)}`} className="font-semibold hover:text-bulb">
                {manager(c.id).name}
              </Link>
              <span className="num text-fog">
                {c.titles} won · {c.runnerUps} runner-up
              </span>
            </li>
          ))}
        </ul>
        <Plain>
          <p>Runner-up means reaching the championship game and losing it. Some managers have lost more finals than they have won.</p>
        </Plain>
      </Section>
    </>
  );
}
