import Link from "next/link";
import { manager, teamIn } from "@/lib/league";
import { newsletter, newsletterParams } from "@/lib/keepsake";
import { f1, f2, rec } from "@/lib/format";
import { Plain } from "@/components/ui";
import { KeepsakePrintButton } from "@/components/KeepsakePrintButton";
import { KeepsakeStyles } from "@/components/KeepsakeStyles";

export const dynamicParams = false;
export function generateStaticParams() {
  return newsletterParams();
}

export async function generateMetadata({ params }: { params: Promise<{ year: string; week: string }> }) {
  const { year, week } = await params;
  return { title: `${year} week ${week} newsletter` };
}

export default async function Newsletter({ params }: { params: Promise<{ year: string; week: string }> }) {
  const p = await params;
  const year = Number(p.year);
  const week = Number(p.week);
  const n = newsletter(year, week)!;
  const name = (id: string) => manager(id).name;
  const tn = (id: string) => teamIn(year, id)?.teamName ?? name(id);

  return (
    <div className="kp">
      <KeepsakeStyles />
      <div className="print:hidden">
        <p className="pt-8 text-sm text-fog">
          <Link href="/print" className="underline hover:text-bulb">
            Print center
          </Link>
        </p>
        <Plain>
          <p>
            A one-page recap of week {week}, built from the real scores. Press Save as PDF to keep it. Written recaps for every week are on the
            Recaps page.
          </p>
        </Plain>
      </div>
      <KeepsakePrintButton label="Save as PDF" />

      <article className="kp-page mx-auto mt-6 max-w-3xl rounded-xl border border-chalk/15 bg-pitch p-5 sm:p-8 print:max-w-none">
        <header className="kp-rule border-b-2 border-bulb pb-3">
          <p className="text-sm uppercase tracking-widest text-fog">Plainfield Fantasy weekly</p>
          <h1 className="display text-4xl sm:text-5xl">
            {year} week {week}
          </h1>
          <p className="text-fog">{n.label}</p>
        </header>

        <section className="mt-4">
          <h2 className="display text-2xl text-bulb">Headline game</h2>
          <p className="mt-1 text-lg font-semibold">
            {tn(n.headline.aId)} <span className="num">{f2(n.headline.aPts)}</span>, {tn(n.headline.bId)} <span className="num">{f2(n.headline.bPts)}</span>
          </p>
          <p className="text-sm text-fog">{n.headline.reason}</p>
        </section>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 print:grid-cols-2">
          <section className="min-w-0">
            <h2 className="display text-2xl text-bulb">Scores</h2>
            <ul className="mt-1 space-y-1 text-sm">
              {n.games.map((g, i) => (
                <li key={i} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 border-b border-chalk/10 pb-1">
                  <span className={`min-w-0 break-words ${g.aPts > g.bPts ? "font-semibold" : "text-fog"}`}>{tn(g.aId)}</span>
                  <span className="num text-right">{f2(g.aPts)}</span>
                  <span className={`min-w-0 break-words ${g.bPts > g.aPts ? "font-semibold" : "text-fog"}`}>{tn(g.bId)}</span>
                  <span className="num text-right">{f2(g.bPts)}</span>
                </li>
              ))}
            </ul>
          </section>

          <div className="min-w-0 space-y-4">
            <section>
              <h2 className="display text-2xl text-bulb">Top scorer</h2>
              <p>
                {tn(n.top.ownerId)} with <span className="num">{f2(n.top.pts)}</span>
              </p>
              <p className="text-sm text-fog">{n.top.pts > n.top.oppPts ? `Beat ${tn(n.top.oppId)}.` : n.top.pts === n.top.oppPts ? `Tied ${tn(n.top.oppId)}.` : `Still lost to ${tn(n.top.oppId)}.`}</p>
            </section>
            <section>
              <h2 className="display text-2xl text-bulb">Worst loss</h2>
              {n.worstLoss ? (
                <>
                  <p>
                    {tn(n.worstLoss.ownerId)} lost by <span className="num">{f2(n.worstLoss.margin)}</span>
                  </p>
                  <p className="text-sm text-fog">
                    {f2(n.worstLoss.pts)} to {f2(n.worstLoss.oppPts)} against {tn(n.worstLoss.oppId)}.
                  </p>
                </>
              ) : (
                <p className="text-fog">No losses decided this week.</p>
              )}
            </section>
            <section>
              <h2 className="display text-2xl text-bulb">Bench blunder</h2>
              {n.blunder ? (
                <>
                  <p>
                    {name(n.blunder.ownerId)} left <span className="num">{f1(n.blunder.gap)}</span> points on the bench
                  </p>
                  {n.blunder.benchedStars.length > 0 && (
                    <p className="text-sm text-fog">Benched: {n.blunder.benchedStars.slice(0, 2).join(", ")}.</p>
                  )}
                </>
              ) : (
                <p className="text-fog">Lineup data covers regular season weeks only.</p>
              )}
            </section>
          </div>
        </div>

        <section className="mt-4">
          <h2 className="display text-2xl text-bulb">{n.standings.title}</h2>
          <div className="mt-1 grid grid-cols-1 gap-x-6 text-sm sm:grid-cols-2 print:grid-cols-2">
            {n.standings.rows.map((r) => (
              <p key={r.ownerId} className="grid grid-cols-[1.5rem_minmax(0,1fr)_auto_auto] gap-x-2 border-b border-chalk/10 py-0.5">
                <span className="num text-fog">{r.rank}</span>
                <span className="min-w-0 truncate">{r.teamName}</span>
                <span className="num">{rec(r.w, r.l, r.t)}</span>
                <span className="num w-14 text-right text-fog">{f1(r.pf)}</span>
              </p>
            ))}
          </div>
        </section>
      </article>
    </div>
  );
}
