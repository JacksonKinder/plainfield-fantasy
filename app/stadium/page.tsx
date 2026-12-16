import Link from "next/link";
import { getModel, manager } from "@/lib/league";
import { lockers, rafters } from "@/lib/stadium";
import { LiveBoard } from "@/components/LiveBoard";
import { PageTitle, Plain, Section } from "@/components/ui";
import { StadiumStyles } from "@/components/StadiumStyles";
import { StadiumRafters } from "@/components/StadiumRafters";
import { StadiumLocker } from "@/components/StadiumLocker";
import { StadiumJumbotron } from "@/components/StadiumJumbotron";

export const metadata = { title: "Stadium" };

const zones = [
  { id: "rafters", label: "Rafters" },
  { id: "locker-room", label: "Locker room" },
  { id: "jumbotron", label: "Jumbotron" },
];

export default function Stadium() {
  const cur = getModel().current;
  const { banners, open } = rafters();
  const all = lockers();
  const roster = all.filter((l) => l.active);
  const alumni = all.filter((l) => !l.active);
  const teams = Object.fromEntries(cur.teams.map((t) => [t.rosterId, { team: t.teamName, owner: manager(t.ownerId).name }]));
  const bracket = cur.bracket.flatMap((g) => {
    const [a, b] = g.slots;
    return a.rosterId != null && b.rosterId != null ? [{ week: g.week, a: a.rosterId, b: b.rosterId, label: g.label }] : [];
  });

  return (
    <>
      <StadiumStyles />
      <PageTitle title="Stadium" sub="Look up at the banners, walk the locker room, then check the big screen." />
      <Plain>
        <p>
          The rafters hold one championship banner for every finished season, oldest first. Each banner shows the champion, their team name that
          year, their regular-season record and the score of the championship game.
          {open.length > 0 && ` The ${open.join(" and ")} spot stays empty until that title game is played.`} The smaller pennants go to the
          runners-up, the teams that reached the championship game and lost.
        </p>
        <p>
          The locker room has a locker for every manager who has played at least one season. Current managers come first, then alumni (managers who
          are not in the {cur.year} league), each group in name order. A jersey number is the roster spot number Sleeper gave that manager in their
          first season, so two managers can share a number when a newcomer took over an old roster spot. The top shelf holds one trophy for each
          title.
        </p>
        <p>
          Records count regular-season games only, including the weekly median game played since 2023. Best season is the season with the most
          regular-season wins, with ties broken by points. Seasons since 2023 have twice as many results as 2022 because of the median game, so this
          measure favors them. The signature player is the one who scored the most points in that manager&apos;s starting lineup, all seasons added up.
          The archetype comes from the <Link href="/personalities" className="text-bulb hover:underline">personalities</Link> page.
        </p>
        <p>
          The jumbotron is the live scoreboard. While this page is open it asks Sleeper for the latest scores every 60 seconds. In playoff weeks it
          shows only the real bracket games.
        </p>
      </Plain>

      <nav aria-label="Stadium sections" className="mt-6 flex flex-wrap gap-2">
        {zones.map((z) => (
          <a
            key={z.id}
            href={`#${z.id}`}
            className="rounded-full border border-chalk/20 px-4 py-1.5 text-sm font-semibold text-fog hover:border-chalk/60 hover:text-chalk"
          >
            {z.label}
          </a>
        ))}
      </nav>

      <div id="rafters" className="scroll-mt-24">
        <Section title="The rafters" note={<p className="mt-1 text-fog">One banner per champion. Pennants for the teams that lost the final.</p>}>
          <StadiumRafters banners={banners} open={open} />
        </Section>
      </div>

      <div id="locker-room" className="scroll-mt-24">
        <Section title="Locker room" note={<p className="mt-1 text-fog">Open a locker for more career facts and a link to the full team page.</p>}>
          <div className="rounded-xl border border-chalk/10 bg-linear-to-b from-black/30 to-transparent p-3 sm:p-5">
            <h3 className="display text-2xl">On the {cur.year} roster</h3>
            <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {roster.map((l) => (
                <li key={l.id}>
                  <StadiumLocker l={l} />
                </li>
              ))}
            </ul>
            {alumni.length > 0 && (
              <>
                <h3 className="display mt-10 text-2xl">Alumni</h3>
                <p className="mt-1 text-sm text-fog">Managers who played here before but are not in the {cur.year} league.</p>
                <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {alumni.map((l) => (
                    <li key={l.id}>
                      <StadiumLocker l={l} />
                    </li>
                  ))}
                </ul>
              </>
            )}
            <div aria-hidden className="mt-6 h-2 rounded-full bg-linear-to-b from-chalk/15 to-transparent" />
          </div>
        </Section>
      </div>

      <div id="jumbotron" className="scroll-mt-24">
        <Section title="Jumbotron" note={<p className="mt-1 text-fog">The live scoreboard, straight from Sleeper.</p>}>
          <StadiumJumbotron>
            <LiveBoard leagueId={cur.leagueId} teams={teams} bracket={bracket} />
          </StadiumJumbotron>
        </Section>
      </div>
    </>
  );
}
