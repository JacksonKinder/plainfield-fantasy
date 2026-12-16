import Link from "next/link";
import { getModel, manager, season as seasonView, teamIn } from "@/lib/league";
import { championPath, seasonFacts } from "@/lib/keepsake";
import { f1, f2, rec } from "@/lib/format";
import { PageTitle, Plain, YearTabs } from "@/components/ui";
import { KeepsakePrintButton } from "@/components/KeepsakePrintButton";
import { KeepsakeStyles } from "@/components/KeepsakeStyles";

export const dynamicParams = false;
export function generateStaticParams() {
  return getModel().seasons.map((s) => ({ year: String(s.year) }));
}

export async function generateMetadata({ params }: { params: Promise<{ year: string }> }) {
  const { year } = await params;
  return { title: `${year} season poster` };
}

export default async function Poster({ params }: { params: Promise<{ year: string }> }) {
  const year = Number((await params).year);
  const s = seasonView(year);
  const f = seasonFacts(year);
  const run = championPath(year);
  const name = (id: string) => manager(id).name;
  const tn = (id: string) => teamIn(year, id)?.teamName ?? name(id);
  const champ = s.champion ? teamIn(year, s.champion) : null;
  const games = s.bracket.filter((g) => g.slots.every((x) => x.ownerId));

  const nums: { big: string; label: string }[] = [
    { big: String(f.gamesPlayed), label: "games played" },
    { big: Math.round(f.totalPoints).toLocaleString("en-US"), label: "total points scored" },
    { big: f1(f.avgScore), label: "average score per team" },
    f.highest ? { big: f2(f.highest.pts), label: `highest score, week ${f.highest.week}` } : null,
    f.blowout ? { big: f2(f.blowout.margin), label: `biggest blowout, week ${f.blowout.week}` } : null,
    f.closest ? { big: f2(f.closest.margin), label: `closest game, week ${f.closest.week}` } : null,
    f.tradeCount ? { big: String(f.tradeCount), label: f.tradeCount === 1 ? "trade made" : "trades made" } : null,
    f.regret ? { big: f1(f.regret.gap), label: `points left on one bench, week ${f.regret.week}` } : null,
  ].filter((x): x is { big: string; label: string } => !!x);

  return (
    <div className="kp">
      <KeepsakeStyles />
      <div className="print:hidden">
        <PageTitle title={`${year} season poster`} sub="The whole season on one sheet." />
        <YearTabs base="/poster" years={getModel().seasons.map((x) => x.year)} active={year} />
        <Plain>
          <p>
            A one-page infographic of the season: the champion, the final table, the playoff bracket and the key numbers. Press Save as PDF to
            print it. For the full book see the{" "}
            <Link href={`/keepsake/${year}`} className="underline hover:text-bulb">
              keepsake book
            </Link>
            .
          </p>
        </Plain>
      </div>
      <KeepsakePrintButton />

      <article className="kp-page mx-auto mt-6 max-w-3xl rounded-xl border border-chalk/15 bg-pitch p-5 sm:p-8 print:max-w-none">
        <header className="kp-rule border-b-2 border-bulb pb-3 text-center">
          <p className="text-sm uppercase tracking-widest text-fog">Plainfield Fantasy</p>
          <h1 className="display text-5xl sm:text-6xl">{year} season</h1>
        </header>

        <section className="mt-4 text-center">
          {champ && s.champion ? (
            <>
              <p className="text-fog">Champion</p>
              <p className="display break-words text-4xl text-bulb sm:text-5xl">{champ.teamName}</p>
              <p>
                {name(s.champion)} · <span className="num">{rec(champ.wins, champ.losses, champ.ties)}</span> · <span className="num">{f1(champ.pf)}</span> points
                {run.games.length > 0 && <span className="text-fog"> · {run.games.filter((g) => g.won).length}-{run.games.filter((g) => !g.won).length} in the playoffs</span>}
              </p>
            </>
          ) : (
            <p className="display text-3xl">The title is still open</p>
          )}
        </section>

        <section className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4 print:grid-cols-4">
          {nums.map((n) => (
            <div key={n.label} className="min-w-0 rounded-md border border-chalk/10 p-2 text-center">
              <p className="num text-2xl text-bulb">{n.big}</p>
              <p className="text-xs text-fog">{n.label}</p>
            </div>
          ))}
        </section>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 print:grid-cols-2">
          <section className="min-w-0">
            <h2 className="display text-2xl text-bulb">Final table</h2>
            <div className="mt-1 text-sm">
              {s.teams.map((t) => (
                <p key={t.rosterId} className="grid grid-cols-[1.5rem_minmax(0,1fr)_auto_auto] gap-x-2 border-b border-chalk/10 py-0.5">
                  <span className="num text-fog">{t.rank}</span>
                  <span className="min-w-0 truncate">{t.teamName}</span>
                  <span className="num">{rec(t.wins, t.losses, t.ties)}</span>
                  <span className="num w-14 text-right text-fog">{f1(t.pf)}</span>
                </p>
              ))}
            </div>
          </section>
          <div className="min-w-0 space-y-4">
            <section>
              <h2 className="display text-2xl text-bulb">Playoff bracket</h2>
              {games.length ? (
                <ul className="mt-1 space-y-1 text-sm">
                  {games.map((g) => (
                    <li key={g.id} className="border-b border-chalk/10 pb-1">
                      <p className="text-xs text-fog">{g.label}, week {g.week}</p>
                      {g.slots.map((x, i) => (
                        <p key={i} className={`flex justify-between gap-2 ${g.winner && g.winner !== x.ownerId ? "text-fog" : "font-semibold"}`}>
                          <span className="min-w-0 truncate">{tn(x.ownerId!)}</span>
                          <span className="num">{x.points != null && x.points > 0 ? f2(x.points) : ""}</span>
                        </p>
                      ))}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-fog">No playoff games set yet.</p>
              )}
            </section>
            {f.highest && (
              <section>
                <h2 className="display text-2xl text-bulb">Best week</h2>
                <p className="text-sm">
                  {tn(f.highest.ownerId)} scored <span className="num">{f2(f.highest.pts)}</span> against {tn(f.highest.oppId)} in week {f.highest.week}.
                </p>
              </section>
            )}
          </div>
        </div>
      </article>
    </div>
  );
}
