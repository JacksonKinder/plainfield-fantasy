import Link from "next/link";
import { manager } from "@/lib/league";
import { pairHistory, pairs } from "@/lib/lists";
import { careers } from "@/lib/stats";
import { f1, f2, pct, rec } from "@/lib/format";
import { Chip, Plain, PageTitle, Scroll, Section } from "@/components/ui";
import { PlaybookRoutes } from "@/components/PlaybookRoutes";
import { TrophyBanner } from "@/components/Trophies";

export const dynamicParams = false;
export function generateStaticParams() {
  return pairs().map(([a, b]) => ({ a, b }));
}

export async function generateMetadata({ params }: { params: Promise<{ a: string; b: string }> }) {
  const { a, b } = await params;
  return { title: `${manager(a).name} vs ${manager(b).name}` };
}

export default async function Pair({ params }: { params: Promise<{ a: string; b: string }> }) {
  const { a, b } = await params;
  const h = pairHistory(a, b);
  const A = manager(a), B = manager(b);
  const cs = careers();
  const ca = cs.find((c) => c.id === a)!, cb = cs.find((c) => c.id === b)!;
  const lead = h.aWins === h.bWins ? "Dead even" : h.aWins > h.bWins ? `${A.name} leads` : `${B.name} leads`;
  const meet = (m: (typeof h.meetings)[number] | undefined) =>
    m ? `${m.season} week ${m.week}: ${A.name} ${f2(m.aPts)}, ${B.name} ${f2(m.bPts)}${m.label && m.label !== "Wild card" ? ` (${m.label})` : ""}` : "-";
  return (
    <>
      <PageTitle title={`${A.name} vs ${B.name}`} sub="The full head-to-head history." />
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-lg border border-chalk/10 bg-pitch p-5 text-center">
          <p className="text-fog">{A.name}</p>
          <p className="display num text-6xl" style={{ color: A.color }}>
            {h.aWins}
          </p>
        </div>
        <div className="rounded-lg border border-bulb/40 bg-pitch p-5 text-center">
          <p className="text-fog">{lead}</p>
          <p className="display text-5xl text-bulb">{rec(h.aWins, h.bWins, h.ties)}</p>
          <p className="mt-1 text-sm text-fog">{h.meetings.length} games</p>
        </div>
        <div className="rounded-lg border border-chalk/10 bg-pitch p-5 text-center">
          <p className="text-fog">{B.name}</p>
          <p className="display num text-6xl" style={{ color: B.color }}>
            {h.bWins}
          </p>
        </div>
      </div>
      <TrophyBanner a={a} b={b} />
      <Plain>
        <p>
          This page covers every regular-season and playoff game between these two managers. The <strong>feud meter</strong> goes up when they
          play often and the games are close. A meter near 100 means a real rivalry. A low meter means they have not played much or the games were
          blowouts.
        </p>
      </Plain>

      <div className="rounded-md border border-chalk/10 bg-pitch/60 p-4">
        <p className="flex justify-between text-sm">
          <span className="text-fog">Feud meter</span>
          <span className="num font-semibold text-bulb">{h.feud} / 100</span>
        </p>
        <div className="mt-2 h-2.5 rounded bg-chalk/10">
          <div className="h-2.5 rounded bg-loss" style={{ width: `${Math.max(2, h.feud)}%` }} />
        </div>
        <p className="mt-3 text-sm text-fog">
          Average margin {h.avgMargin} points · {A.name} scored {f1(h.aPf)} total, {B.name} scored {f1(h.bPf)}
        </p>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="rounded-md border border-chalk/10 bg-pitch/60 p-4">
          <p className="font-semibold text-bulb">Closest game</p>
          <p className="text-sm">{meet(h.closest)}</p>
        </div>
        <div className="rounded-md border border-chalk/10 bg-pitch/60 p-4">
          <p className="font-semibold text-bulb">Biggest blowout</p>
          <p className="text-sm">{meet(h.biggest)}</p>
        </div>
      </div>

      {h.meetings.length > 0 && (
        <Section title="The playbook">
          <PlaybookRoutes a={{ name: A.name, color: A.color }} b={{ name: B.name, color: B.color }} games={h.meetings.map((m) => ({ season: m.season, week: m.week, aPts: m.aPts, bPts: m.bPts }))} />
        </Section>
      )}

      <Section title="Side by side">
        <Scroll>
          <table className="tbl">
            <thead>
              <tr>
                <th />
                <th className="r">{A.name}</th>
                <th className="r">{B.name}</th>
              </tr>
            </thead>
            <tbody>
              {[
                ["Titles", ca.titles, cb.titles],
                ["Runner-ups", ca.runnerUps, cb.runnerUps],
                ["Playoff trips", ca.playoffs, cb.playoffs],
                ["Career record", rec(ca.wins, ca.losses, ca.ties), rec(cb.wins, cb.losses, cb.ties)],
                ["Win rate", pct(ca.winPct), pct(cb.winPct)],
              ].map(([k, x, y]) => (
                <tr key={k as string}>
                  <td className="text-fog">{k}</td>
                  <td className="r num">{x}</td>
                  <td className="r num">{y}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Scroll>
      </Section>

      <Section title="Every meeting">
        <Scroll>
          <table className="tbl">
            <thead>
              <tr>
                <th>When</th>
                <th className="r">{A.name}</th>
                <th className="r">{B.name}</th>
                <th>Winner</th>
              </tr>
            </thead>
            <tbody>
              {h.meetings.map((m, i) => (
                <tr key={i}>
                  <td className="num text-fog">
                    {m.season} week {m.week}
                    {m.label && m.label !== "Wild card" ? ` · ${m.label}` : ""}
                  </td>
                  <td className={`r num ${m.aPts > m.bPts ? "font-bold" : "text-fog"}`}>{f2(m.aPts)}</td>
                  <td className={`r num ${m.bPts > m.aPts ? "font-bold" : "text-fog"}`}>{f2(m.bPts)}</td>
                  <td>
                    <Chip id={m.aPts > m.bPts ? a : b} link={false} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Scroll>
      </Section>
      <p className="mt-8 text-sm text-fog">
        <Link href="/rivalry-center/rivalries" className="text-bulb underline">
          Back to the rivalry grid
        </Link>
      </p>
    </>
  );
}
