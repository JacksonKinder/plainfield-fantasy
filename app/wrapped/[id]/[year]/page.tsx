import Link from "next/link";
import { getModel, manager } from "@/lib/league";
import { wrapped } from "@/lib/series";
import { pLabel } from "@/lib/analytics";
import { f1, f2, pct, rec, signed } from "@/lib/format";
import type { ReactNode } from "react";

export const dynamicParams = false;
export function generateStaticParams() {
  return getModel().seasons.flatMap((s) => s.teams.map((t) => ({ id: t.ownerId, year: String(s.year) })));
}

function Card({ children, accent }: { children: ReactNode; accent?: string }) {
  return (
    <section className="grid min-h-[78vh] snap-center place-items-center px-4 py-10 text-center">
      <div className="max-w-2xl">
        <div className="mx-auto mb-6 h-1 w-16 rounded" style={{ background: accent }} />
        {children}
      </div>
    </section>
  );
}
const Big = ({ children, color }: { children: ReactNode; color?: string }) => (
  <p className="display num text-7xl sm:text-9xl" style={{ color: color ?? "#ff8433" }}>
    {children}
  </p>
);
const Small = ({ children }: { children: ReactNode }) => <p className="mt-4 text-xl text-chalk/90">{children}</p>;

export async function generateMetadata({ params }: { params: Promise<{ id: string; year: string }> }) {
  const { id, year } = await params;
  return { title: `${manager(decodeURIComponent(id)).name} ${year} Wrapped` };
}

export default async function WrappedPage({ params }: { params: Promise<{ id: string; year: string }> }) {
  const { id: raw, year: y } = await params;
  const id = decodeURIComponent(raw);
  const year = Number(y);
  const w = wrapped(id, year)!;
  const me = manager(id);
  const c = me.color;
  const name = (x: string) => manager(x).name;
  const finish = w.finish === 1 ? "Champion" : w.finish === 2 ? "Runner-up" : w.finish ? `${w.finish}${w.finish === 3 ? "rd" : "th"} place` : w.team.madePlayoffs ? "Made the playoffs" : "Missed the playoffs";
  return (
    <div className="snap-y snap-proximity">
      <Card accent={c}>
        <p className="text-xl text-fog">{year} Wrapped</p>
        <p className="display text-7xl sm:text-9xl" style={{ color: c }}>{me.name}</p>
        <Small>{w.team.teamName}</Small>
        <p className="mt-8 text-fog">Scroll to begin</p>
      </Card>
      <Card accent={c}>
        <Small>Your record</Small>
        <Big>{rec(w.team.wins, w.team.losses, w.team.ties)}</Big>
        <Small>
          Rank {w.team.rank} · {f1(w.team.pf)} points · {w.complete ? finish : w.team.madePlayoffs ? "In the playoffs" : "Out of the playoffs"}
        </Small>
      </Card>
      {w.best && (
        <Card accent={c}>
          <Small>Your best week</Small>
          <Big>{f2(w.best.pts)}</Big>
          <Small>
            Week {w.best.week} against {name(w.best.opp)}. {w.best.pts > w.best.oppPts ? "You won." : "You still lost. Brutal."}
          </Small>
        </Card>
      )}
      {w.worst && (
        <Card accent={c}>
          <Small>Your worst week</Small>
          <Big color="#ff7a93">{f2(w.worst.pts)}</Big>
          <Small>Week {w.worst.week} against {name(w.worst.opp)}. We do not talk about it.</Small>
        </Card>
      )}
      {w.star && (
        <Card accent={c}>
          <Small>Your MVP</Small>
          <p className="display text-5xl sm:text-7xl" style={{ color: c }}>{pLabel(w.star.pid)}</p>
          <Small>{f1(w.star.pts)} points in your starting lineup.</Small>
        </Card>
      )}
      {w.pickup && (
        <Card accent={c}>
          <Small>Best waiver pickup</Small>
          <p className="display text-5xl sm:text-7xl" style={{ color: c }}>{pLabel(w.pickup.pid)}</p>
          <Small>Added in week {w.pickup.week}. {f1(w.pickup.started)} points as a starter.</Small>
        </Card>
      )}
      <Card accent={c}>
        <Small>Trades</Small>
        <Big color={w.tradeNet >= 0 ? "#3df0b0" : "#ff7a93"}>{w.tradeCount ? signed(w.tradeNet) : "0"}</Big>
        <Small>{w.tradeCount ? `net points across ${w.tradeCount} ${w.tradeCount === 1 ? "trade" : "trades"}.` : "No trades this year. Playing it safe."}</Small>
      </Card>
      <Card accent={c}>
        <Small>Luck</Small>
        <Big color={w.luck >= 0 ? "#3df0b0" : "#ff7a93"}>{signed(w.luck)}</Big>
        <Small>wins from the schedule. {w.luck > 0.5 ? "The schedule was kind." : w.luck < -0.5 ? "The schedule was cruel." : "You got what you earned."}</Small>
        {w.efficiency != null && <Small>Lineup efficiency: {pct(w.efficiency)}</Small>}
      </Card>
      <Card accent={c}>
        <Small>Your rivals</Small>
        {w.victim && <p className="mt-4 text-2xl">You beat <span className="font-bold text-win">{name(w.victim[0])}</span> {w.victim[1]} {w.victim[1] === 1 ? "time" : "times"}.</p>}
        {w.nemesis && <p className="mt-3 text-2xl">You lost to <span className="font-bold text-loss">{name(w.nemesis[0])}</span> {w.nemesis[1]} {w.nemesis[1] === 1 ? "time" : "times"}.</p>}
      </Card>
      <Card accent={c}>
        <Small>Elo rating</Small>
        <Big>{w.eloNow}</Big>
        <Small>{w.eloChange >= 0 ? "Up" : "Down"} {Math.abs(w.eloChange)} points this season.</Small>
        {w.draftTotal != null && <Small>Draft value: {signed(w.draftTotal)} points.</Small>}
      </Card>
      <Card accent={c}>
        <p className="display text-6xl" style={{ color: c }}>That was {year}.</p>
        <p className="mt-6">
          <Link href={`/yearbook/${year}`} className="text-bulb underline">The {year} yearbook</Link> · <Link href={`/teams/${encodeURIComponent(id)}/${year}`} className="text-bulb underline">Your season page</Link> · <Link href={`/og/manager/${encodeURIComponent(id)}`} className="text-bulb underline">Share card</Link>
        </p>
      </Card>
    </div>
  );
}
