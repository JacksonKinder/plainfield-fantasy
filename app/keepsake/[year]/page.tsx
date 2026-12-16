import Link from "next/link";
import type { ReactNode } from "react";
import { getModel, manager, season as seasonView, teamIn } from "@/lib/league";
import { yearbook } from "@/lib/stories";
import { championPath, managerPages, seasonFacts, type Line } from "@/lib/keepsake";
import { f1, f2, rec, signed } from "@/lib/format";
import { PageTitle, Plain, YearTabs } from "@/components/ui";
import { KeepsakePrintButton } from "@/components/KeepsakePrintButton";
import { KeepsakeStyles } from "@/components/KeepsakeStyles";

export const dynamicParams = false;
export function generateStaticParams() {
  return getModel().seasons.map((s) => ({ year: String(s.year) }));
}

export async function generateMetadata({ params }: { params: Promise<{ year: string }> }) {
  const { year } = await params;
  return { title: `${year} keepsake book` };
}

const name = (id: string) => manager(id).name;

function Page({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <section className={`kp-page mt-6 rounded-xl border border-chalk/15 bg-pitch p-5 sm:p-10 ${className}`}>{children}</section>
  );
}

function H({ children }: { children: ReactNode }) {
  return <h2 className="display text-3xl text-bulb sm:text-4xl">{children}</h2>;
}

function Stat({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0 rounded-md border border-chalk/10 p-3">
      <p className="text-sm text-fog">{label}</p>
      <div className="mt-1">{children}</div>
    </div>
  );
}

export default async function Keepsake({ params }: { params: Promise<{ year: string }> }) {
  const year = Number((await params).year);
  const s = seasonView(year);
  const yb = yearbook(year);
  const facts = seasonFacts(year);
  const pages = managerPages(year);
  const run = championPath(year);
  const champ = s.champion ? teamIn(year, s.champion) : null;
  const champPage = pages.find((p) => p.ownerId === s.champion);
  const tn = (id: string) => teamIn(year, id)?.teamName ?? name(id);
  const lineText = (l: Line) => `${tn(l.ownerId)} ${f2(l.pts)}, ${tn(l.oppId)} ${f2(l.oppPts)} (week ${l.week})`;
  const games = s.bracket.filter((g) => g.slots.every((x) => x.ownerId));
  const finishWord = (f: number | null) => (f === 1 ? "Champion" : f === 2 ? "Runner-up" : f === 3 ? "Third place" : f ? `Finished ${f}` : "");

  return (
    <div className="kp">
      <KeepsakeStyles />
      <div className="print:hidden">
        <PageTitle title={`${year} keepsake book`} sub="A printable book of the season. Each card below is one printed page." />
        <YearTabs base="/keepsake" years={getModel().seasons.map((x) => x.year)} active={year} />
        <Plain>
          <p>
            Keepsake mode lays the season out as a book: a cover, the champion, standings, the bracket, one page per manager, awards, records and a
            blank page for signatures. Press Save as PDF, then choose Save as PDF as the printer. Related pages: the{" "}
            <Link href={`/yearbook/${year}`} className="underline hover:text-bulb">
              yearbook
            </Link>
            , the{" "}
            <Link href={`/poster/${year}`} className="underline hover:text-bulb">
              poster
            </Link>{" "}
            and the{" "}
            <Link href="/print" className="underline hover:text-bulb">
              print center
            </Link>
            .
          </p>
        </Plain>
      </div>
      <KeepsakePrintButton />

      {/* Cover */}
      <Page className="grid min-h-[28rem] place-items-center text-center">
        <div>
          <p className="text-lg uppercase tracking-widest text-fog">Plainfield Fantasy</p>
          <p className="display mt-4 text-7xl text-bulb sm:text-9xl">{year}</p>
          <p className="display mt-2 text-3xl sm:text-5xl">Season book</p>
          <div className="kp-rule mx-auto my-8 w-24 border-t-2 border-bulb" />
          {champ && s.champion ? (
            <>
              <p className="text-fog">Champion</p>
              <p className="display mt-1 break-words text-4xl sm:text-5xl">{champ.teamName}</p>
              <p className="mt-1 text-lg">{name(s.champion)}</p>
            </>
          ) : (
            <p className="display text-3xl">The title is still open</p>
          )}
        </div>
      </Page>

      {/* Champion */}
      <Page>
        <H>The champion</H>
        {champ && s.champion && champPage ? (
          <>
            <p className="display mt-4 break-words text-4xl sm:text-5xl">{champ.teamName}</p>
            <p className="mt-1 text-lg text-fog">{name(s.champion)}</p>
            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3 print:grid-cols-3">
              <Stat label="Record">
                <p className="num text-2xl">{rec(champ.wins, champ.losses, champ.ties)}</p>
              </Stat>
              <Stat label="Points for">
                <p className="num text-2xl">{f1(champ.pf)}</p>
              </Stat>
              <Stat label="Standings rank">
                <p className="num text-2xl">{champ.rank}</p>
              </Stat>
            </div>
            <h3 className="display mt-8 text-2xl">Path through the bracket</h3>
            {run.bye && <p className="mt-2 text-fog">Started the playoffs with a first round bye.</p>}
            <ul className="mt-3 space-y-2">
              {run.games.map((g) => (
                <li key={g.label + g.week} className="flex min-w-0 flex-wrap justify-between gap-x-4 rounded-md border border-chalk/10 px-4 py-2">
                  <span>
                    <span className="text-fog">{g.label}, week {g.week}</span> · {g.won ? "beat" : "lost to"} {tn(g.oppId)}
                  </span>
                  <span className="num">
                    {f2(g.pts)} to {f2(g.oppPts)}
                  </span>
                </li>
              ))}
            </ul>
            {champPage.mvp && (
              <p className="mt-6">
                <span className="text-fog">Most valuable player:</span> <span className="font-semibold">{champPage.mvp.label}</span> with{" "}
                <span className="num">{f1(champPage.mvp.pts)}</span> starter points in <span className="num">{champPage.mvp.weeks}</span> starts.
              </p>
            )}
          </>
        ) : (
          <p className="mt-4 text-lg">The playoffs are still being played. This page fills in once a champion is crowned.</p>
        )}
      </Page>

      {/* Standings */}
      <Page>
        <H>Final standings</H>
        <div className="mt-4 overflow-x-auto">
          <table className="tbl">
            <thead>
              <tr>
                <th>#</th>
                <th>Team</th>
                <th className="r">Record</th>
                <th className="r">Points for</th>
                <th className="r">Points against</th>
              </tr>
            </thead>
            <tbody>
              {s.teams.map((t) => (
                <tr key={t.rosterId}>
                  <td className="num text-fog">{t.rank}</td>
                  <td>
                    <p className="font-semibold">{t.teamName}</p>
                    <p className="text-sm text-fog">
                      {name(t.ownerId)}
                      {s.complete && t.finish && t.finish <= 3 ? ` · ${finishWord(t.finish)}` : ""}
                    </p>
                  </td>
                  <td className="r num">{rec(t.wins, t.losses, t.ties)}</td>
                  <td className="r num">{f1(t.pf)}</td>
                  <td className="r num">{f1(t.pa)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Page>

      {/* Bracket */}
      <Page>
        <H>Playoff bracket</H>
        {games.length ? (
          <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 print:grid-cols-2">
            {games.map((g) => (
              <li key={g.id} className="rounded-md border border-chalk/10 px-4 py-3 text-sm">
                <p className="text-fog">
                  {g.label}, week {g.week}
                </p>
                {g.slots.map((x, n) => (
                  <p key={n} className={`flex justify-between gap-3 ${g.winner && g.winner !== x.ownerId ? "opacity-60" : "font-semibold"}`}>
                    <span className="min-w-0 break-words">{tn(x.ownerId!)}</span>
                    <span className="num">{x.points != null && x.points > 0 ? f2(x.points) : ""}</span>
                  </p>
                ))}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-fog">No playoff games have been set yet.</p>
        )}
      </Page>

      {/* One page per manager */}
      {pages.map((p) => (
        <Page key={p.ownerId}>
          <p className="text-fog">
            {ordinalRank(p.rank)} in the standings{p.finish ? ` · ${finishWord(p.finish)}` : ""}
          </p>
          <p className="display mt-1 break-words text-4xl text-bulb sm:text-5xl">{p.teamName}</p>
          <p className="text-lg">{name(p.ownerId)}</p>
          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 print:grid-cols-2">
            <Stat label="Record and points">
              <p className="num">
                {p.record} · {f1(p.pf)} for · {f1(p.pa)} against
              </p>
            </Stat>
            <Stat label="Best week">
              <p>{p.best ? <><span className="num">{f2(p.best.pts)}</span> vs {tn(p.best.oppId)}, week {p.best.week}</> : "None yet"}</p>
            </Stat>
            <Stat label="Worst week">
              <p>{p.worst ? <><span className="num">{f2(p.worst.pts)}</span> vs {tn(p.worst.oppId)}, week {p.worst.week}</> : "None yet"}</p>
            </Stat>
            <Stat label="Most valuable player">
              <p>{p.mvp ? <>{p.mvp.label}, <span className="num">{f1(p.mvp.pts)}</span> starter points</> : "None yet"}</p>
            </Stat>
            <Stat label="Best pickup">
              <p>{p.pickup ? <>{p.pickup.label}, <span className="num">{f1(p.pickup.pts)}</span> started points (added week {p.pickup.week})</> : "No pickup was started"}</p>
            </Stat>
            <Stat label="Best draft value">
              <p>{p.draft ? <>{p.draft.label}, round {p.draft.round}, <span className="num">{signed(p.draft.value)}</span> points vs nearby picks</> : "No draft data"}</p>
            </Stat>
            <div className="min-w-0 rounded-md border border-chalk/10 p-3 sm:col-span-2 print:col-span-2">
              <p className="text-sm text-fog">Biggest trade</p>
              <p className="mt-1">
                {p.trade ? (
                  <>
                    Week {p.trade.week}{p.trade.withId ? ` with ${name(p.trade.withId)}` : ""}: got {p.trade.gets.join(", ") || "no players"}, gave{" "}
                    {p.trade.gives.join(", ") || "no players"}. Net <span className="num">{signed(p.trade.net)}</span> points.
                  </>
                ) : (
                  "No trades this season"
                )}
              </p>
            </div>
          </div>
          <p className="mt-6 max-w-[62ch] leading-relaxed">{p.paragraph}</p>
        </Page>
      ))}

      {/* Awards and moments */}
      <Page>
        <H>Awards</H>
        <ul className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 print:grid-cols-2">
          {yb.awards.map((a) => (
            <li key={a.title} className="rounded-md border border-chalk/10 px-4 py-2">
              <p className="font-semibold text-bulb">{a.title}</p>
              <p>{name(a.who)}</p>
              <p className="text-sm text-fog">{a.text}</p>
            </li>
          ))}
        </ul>
        <h3 className="display mt-8 text-2xl">Moments</h3>
        <ul className="mt-3 space-y-2">
          {yb.moments.map((m) => (
            <li key={m.title} className="rounded-md border border-chalk/10 px-4 py-2 text-sm">
              <span className="font-semibold text-bulb">{m.title}</span> <span className="text-fog">week {m.week}</span>
              <p>{m.text}</p>
            </li>
          ))}
        </ul>
      </Page>

      {/* Records */}
      <Page>
        <H>Season records</H>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 print:grid-cols-2">
          <Stat label="Highest week">{facts.highest ? <p>{lineText(facts.highest)}</p> : <p>None yet</p>}</Stat>
          <Stat label="Lowest week">{facts.lowest ? <p>{lineText(facts.lowest)}</p> : <p>None yet</p>}</Stat>
          <Stat label="Biggest blowout">
            {facts.blowout ? (
              <p>
                {lineText(facts.blowout)}, margin <span className="num">{f2(facts.blowout.margin)}</span>
              </p>
            ) : (
              <p>None yet</p>
            )}
          </Stat>
          <Stat label="Closest game">
            {facts.closest ? (
              <p>
                {lineText(facts.closest)}, margin <span className="num">{f2(facts.closest.margin)}</span>
              </p>
            ) : (
              <p>None yet</p>
            )}
          </Stat>
          <Stat label="Most points scored">
            {facts.topTeam ? (
              <p>
                {facts.topTeam.teamName}, <span className="num">{f1(facts.topTeam.pf)}</span>
              </p>
            ) : (
              <p>None yet</p>
            )}
          </Stat>
          <Stat label="Most points left on the bench">
            {facts.regret ? (
              <p>
                {name(facts.regret.ownerId)}, <span className="num">{f1(facts.regret.gap)}</span> in week {facts.regret.week}
              </p>
            ) : (
              <p>None yet</p>
            )}
          </Stat>
        </div>
        <p className="mt-4 text-sm text-fog">
          Records count finished regular season and playoff games. Consolation games are left out.
        </p>
      </Page>

      {/* Signatures */}
      <Page className="min-h-[28rem]">
        <H>Signatures</H>
        <p className="mt-2 text-fog">Everyone signs the {year} book.</p>
        <ul className="mt-6 grid grid-cols-1 gap-x-8 gap-y-8 sm:grid-cols-2 print:grid-cols-2">
          {s.teams.map((t) => (
            <li key={t.rosterId} className="border-b border-chalk/40 pb-1 pt-6 text-sm text-fog">
              {name(t.ownerId)}
            </li>
          ))}
        </ul>
      </Page>
    </div>
  );
}

function ordinalRank(n: number) {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}
