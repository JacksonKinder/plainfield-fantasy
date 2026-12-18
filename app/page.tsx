import Link from "next/link";
import { getModel, teamIn, manager, type Game, type SeasonView } from "@/lib/league";
import { careers } from "@/lib/stats";
import { f1, f2, rec, when } from "@/lib/format";
import { Chip, Plain, Section, Scroll } from "@/components/ui";
import { SeasonIntro } from "@/components/SeasonIntro";
import { LiveScores, LiveTug } from "@/components/LiveGame";
import { BracketFrame } from "@/components/BracketFrame";
import { WeekInHistory } from "@/components/WeekInHistory";
import { ManagerOfWeek } from "@/components/ManagerOfWeek";
import { WinConfetti } from "@/components/WinConfetti";

function ScoreRow({ g, i, final, leagueId }: { g: Game; i: number; final: boolean; leagueId: string }) {
  const year = g.season;
  const live = { league: leagueId, week: g.week, aRoster: g.a.rosterId, bRoster: g.b.rosterId, aInit: g.a.points, bInit: g.b.points, final };
  const aWin = final && g.a.points > g.b.points;
  const bWin = final && g.b.points > g.a.points;
  const side = (s: Game["a"], win: boolean, lose: boolean, align: "left" | "right") => (
    <div className={`min-w-0 ${align === "right" ? "text-right" : ""} ${lose ? "opacity-55" : ""}`}>
      <p className="truncate text-lg font-semibold">{teamIn(year, s.ownerId)?.teamName}</p>
      <p className={`text-sm text-fog ${align === "right" ? "flex justify-end" : ""}`}>
        <Chip id={s.ownerId} />
      </p>
      <span className="sr-only">{win ? "Winner" : ""}</span>
    </div>
  );
  return (
    <li
      className="light-up grid grid-cols-2 items-center gap-x-4 gap-y-2 border-b border-chalk/10 px-4 py-4 last:border-0 sm:grid-cols-[1fr_auto_1fr] sm:gap-8 sm:px-6"
      style={{ ["--i" as string]: i }}
    >
      {side(g.a, aWin, bWin, "left")}
      <LiveScores {...live} />
      {side(g.b, bWin, aWin, "right")}
      <LiveTug {...live} />
    </li>
  );
}

function Bracket({ s }: { s: SeasonView }) {
  const seed = (id: string | null) => s.teams.find((t) => t.ownerId === id)?.rank;
  const rounds = [...new Set(s.bracket.map((g) => g.round))].sort((a, b) => a - b);
  const byId = new Map(s.bracket.map((g) => [g.id, g]));
  const links = s.bracket.flatMap((g) =>
    g.slots.flatMap((sl, i) => {
      const feeder = byId.get(sl.feeder?.game ?? -1);
      return sl.feeder && feeder ? [{ from: feeder.id, to: g.id, slot: i as 0 | 1, lit: sl.feeder.kind === "w" && !!feeder.winner }] : [];
    }),
  );
  return (
    <BracketFrame links={links}>
    <div className="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-14">
      {rounds.map((r) => (
        <div key={r} className="md:flex md:flex-col">
          <h3 className="mb-2 font-semibold text-bulb">
            {s.bracket.find((g) => g.round === r && g.label !== "Third place" && g.label !== "Fifth place")?.label ?? "Consolation"} · week{" "}
            {s.bracket.find((g) => g.round === r)?.week}
          </h3>
          <ul className="flex flex-col gap-3 md:flex-1 md:justify-around">
            {s.bracket
              .filter((g) => g.round === r)
              .map((g) => (
                <li key={g.id} data-game={g.id} className="rounded-md border border-chalk/10 bg-pitch/60">
                  {g.label === "Third place" || g.label === "Fifth place" ? (
                    <p className="border-b border-chalk/10 px-3 py-1 text-xs text-fog">{g.label}</p>
                  ) : null}
                  {g.slots.map((sl, i) => (
                    <p key={i} data-slot={`${g.id}-${i}`} className={`flex items-center justify-between gap-3 px-3 py-2 ${i === 0 ? "border-b border-chalk/10" : ""} ${g.winner && sl.ownerId && g.winner !== sl.ownerId ? "opacity-50" : ""}`}>
                      <span className="min-w-0 truncate">
                        {sl.ownerId ? (
                          <>
                            <span className="num mr-2 text-fog">{seed(sl.ownerId)}</span>
                            <span className={g.winner === sl.ownerId ? "font-bold" : ""}>{teamIn(s.year, sl.ownerId)?.teamName}</span>
                          </>
                        ) : (
                          <span className="text-fog">{sl.from}</span>
                        )}
                      </span>
                      {sl.points != null && sl.points > 0 && <span className="num font-semibold text-bulb">{f2(sl.points)}</span>}
                    </p>
                  ))}
                </li>
              ))}
          </ul>
        </div>
      ))}
    </div>
    </BracketFrame>
  );
}

export default function Home() {
  const m = getModel();
  const cur = m.current;
  const week = cur.latestWeek;
  const weekGames = m.games
    .filter((g) => g.season === cur.year && g.week === week)
    .sort((a, b) => Number(b.kind === "playoff") - Number(a.kind === "playoff") || b.a.points + b.b.points - (a.a.points + a.b.points));
  const main = weekGames.filter((g) => g.kind !== "consolation");
  const shown = main.length ? main : weekGames;
  const isPlayoffs = week >= cur.playoffStart;
  const labels = [...new Set(shown.map((g) => g.label).filter(Boolean))];
  const prev = m.seasons.filter((s) => s.complete).at(-1);
  const champ = prev?.champion ? { id: prev.champion, team: teamIn(prev.year, prev.champion)?.teamName, year: prev.year } : null;
  const recent = m.moves.slice(0, 6);
  const isFinal = cur.complete || (m.nflWeek > 0 && week < m.nflWeek);
  const round1 = cur.bracket.filter((g) => g.round === 1).length;
  const byes = cur.playoffTeams - 2 * round1;
  const top = careers().slice(0, 3);

  return (
    <>
      {isFinal && <WinConfetti weekKey={`${cur.year}-${week}`} week={week} winners={shown.flatMap((g) => (g.a.points > g.b.points ? [g.a.ownerId] : g.b.points > g.a.points ? [g.b.ownerId] : []))} />}
      {champ && champ.team && <SeasonIntro team={champ.team} manager={manager(champ.id).name} year={champ.year} />}
      {cur.complete && (
        <aside className="mt-6 rounded-lg border border-bulb/50 bg-pitch p-5">
          <p className="display text-3xl text-bulb">It is the offseason</p>
          <p className="mt-1">The {cur.year} season is over. Look back at the <Link className="text-bulb underline" href={`/yearbook/${cur.year}`}>yearbook</Link>, find a keeper in <Link className="text-bulb underline" href="/drafts/draft-day">draft day</Link>, or relive it in <Link className="text-bulb underline" href="/wrapped">Wrapped</Link>.</p>
        </aside>
      )}
      <section className="pt-10">
        <p className="text-fog">
          {cur.year} season · {cur.complete ? "Complete" : isPlayoffs ? "Playoffs" : "Regular season"} · {isFinal ? "Final scores" : "Scores still updating"}
        </p>
        <h1 className="display text-6xl sm:text-8xl">Week {week}</h1>
        {labels.length > 0 && <p className="mt-2 text-xl text-bulb">{labels.join(" and ")}</p>}
        <div className="mt-6 overflow-hidden rounded-lg border border-bulb/40 bg-pitch shadow-[0_0_60px_-20px_rgb(243_182_58/0.35)]">
          <ul>
            {shown.map((g, i) => (
              <ScoreRow key={`${g.a.rosterId}-${g.b.rosterId}`} g={g} i={i} final={isFinal} leagueId={cur.leagueId} />
            ))}
          </ul>
        </div>
        {!isFinal && <p className="mt-2 text-xs text-fog">Scores refresh every minute on game days. They are provisional: the NFL can adjust stats through Tuesday.</p>}
        {m.nflWeek > week && (
          <p className="mt-4">
            <Link href="/preview" className="font-semibold text-bulb underline">Week {m.nflWeek} previews</Link> <span className="text-fog">are up next.</span>
          </p>
        )}
        <Plain>
          <p>
            These are this week&apos;s games. Each row is two teams and their fantasy scores. Scores update as NFL games finish, so a number can
            still change until the week is over. The team with the higher score wins.
          </p>
        </Plain>
      </section>

      {cur.bracket.length > 0 && (
        <Section title={cur.complete ? `${cur.year} playoff bracket` : "Playoff bracket"}>
          <Bracket s={cur} />
          <Plain>
            <p>
              The bracket is the playoff tree. Win and you move on, lose and you are out. The number next to each team is its seed, which is its
              regular-season rank.
              {byes > 0 && ` The top ${byes} seeds skip the first round.`} Teams still to be decided show as the winner of an earlier game.
            </p>
          </Plain>
        </Section>
      )}

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1.4fr_1fr]">
        <Section title={`${cur.year} standings`}>
          <Scroll>
            <table className="tbl">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Team</th>
                  <th className="r">Record</th>
                  <th className="r">Points for</th>
                </tr>
              </thead>
              <tbody>
                {cur.teams.map((t) => (
                  <tr key={t.rosterId} className={t.rank === cur.playoffTeams ? "[&>td]:border-b-2 [&>td]:border-b-bulb/60" : ""}>
                    <td className="num text-fog">{t.rank}</td>
                    <td>
                      <p className="font-semibold">{t.teamName}</p>
                      <p className="text-sm text-fog">
                        <Chip id={t.ownerId} />
                      </p>
                    </td>
                    <td className="r num">{rec(t.wins, t.losses, t.ties)}</td>
                    <td className="r num">{f1(t.pf)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Scroll>
          <Plain>
            <p>
              Teams are ranked by wins, then by total points scored. The orange line marks the playoff cutoff: the top {cur.playoffTeams} teams
              get in. Record counts head-to-head games{cur.hasMedian ? " plus a bonus game each week against the league median" : ""}.{" "}
              <Link href={`/standings/${cur.year}`} className="font-semibold text-bulb underline">
                See the full table with luck stats
              </Link>
              .
            </p>
          </Plain>
        </Section>

        <div>
          {champ && (
            <Section title="Reigning champion">
              <Link href={`/teams/${encodeURIComponent(champ.id)}`} className="block rounded-lg border border-bulb/50 bg-pitch p-5 hover:bg-sideline">
                <p className="display text-4xl text-bulb">{champ.team}</p>
                <p className="mt-1 text-fog">
                  {manager(champ.id).name} · {champ.year} champion
                </p>
              </Link>
              <p className="mt-3 text-sm text-fog">
                <Link href="/trophy-room" className="font-semibold text-bulb underline">
                  Every champion since 2022
                </Link>
              </p>
            </Section>
          )}
          <Section title="Most titles">
            <ol className="space-y-2">
              {top.map((c) => (
                <li key={c.id} className="flex items-center justify-between border-b border-chalk/10 pb-2">
                  <Chip id={c.id} />
                  <span className="num text-fog">
                    {c.titles} {c.titles === 1 ? "title" : "titles"} · {c.runnerUps} runner-up
                  </span>
                </li>
              ))}
            </ol>
          </Section>
        </div>
      </div>

      <ManagerOfWeek />

      <WeekInHistory />

      <Section title="Latest moves">
        <ul className="divide-y divide-chalk/10 rounded-md border border-chalk/10 bg-pitch/60">
          {recent.map((mv, i) => (
            <li key={i} className="px-4 py-3 text-sm">
              <p className="font-semibold">
                <span className="rounded bg-chalk/10 px-2 py-0.5 text-xs">{mv.kind}</span>{" "}
                <span className="text-fog">
                  {when(mv.when)} · week {mv.week}
                </span>
              </p>
              {mv.teams.map((t) => (
                <p key={t.rosterId} className="mt-1">
                  <span className="font-semibold">{manager(t.ownerId).name}</span>
                  {t.gets.length > 0 && <> gets {t.gets.join(", ")}</>}
                  {t.gives.length > 0 && <> and gives up {t.gives.join(", ")}</>}
                </p>
              ))}
            </li>
          ))}
          {!recent.length && <li className="px-4 py-3 text-fog">No moves yet.</li>}
        </ul>
        <Plain>
          <p>
            A move is any time a team changes its roster: a trade between two teams, a waiver pickup (claiming a free player in priority
            order), or a free-agent add.{" "}
            <Link href={`/transactions/${cur.year}`} className="font-semibold text-bulb underline">
              See every move
            </Link>
            .
          </p>
        </Plain>
      </Section>
    </>
  );
}
