"use client";

import { CountUp } from "@/components/CountUp";
import { FlashScore } from "@/components/FlashScore";
import { TugBar } from "@/components/TugBar";
import { useLive } from "@/lib/live-client";

// The score block of one game on the home page. Finished games show their saved numbers. Games still going switch to live numbers from
// Sleeper, refreshed every 30 seconds while games are on (lib/live-client.ts), and the win-chance bar follows them.
type Props = { league: string; week: number; aRoster: number; bRoster: number; aInit: number; bInit: number; final: boolean };

function useScores({ league, week, aRoster, bRoster, aInit, bInit, final }: Props) {
  const live = useLive(league);
  const fresh = !final && live.week === week && live.points[aRoster] != null && live.points[bRoster] != null;
  return { fresh, a: fresh ? live.points[aRoster] : aInit, b: fresh ? live.points[bRoster] : bInit };
}

export function LiveScores(p: Props) {
  const { fresh, a, b } = useScores(p);
  const aWin = p.final && a > b;
  const bWin = p.final && b > a;
  return (
    <div className="display num order-first col-span-2 flex items-baseline justify-center gap-3 text-5xl text-bulb sm:order-none sm:col-span-1 sm:text-6xl">
      <span className={`${fresh ? "" : "bulbs"} ${bWin ? "opacity-60" : ""}`}>{fresh ? <FlashScore value={a} /> : <CountUp value={a} decimals={2} />}</span>
      <span className="text-base text-fog sm:text-xl">to</span>
      <span className={`${fresh ? "" : "bulbs"} ${aWin ? "opacity-60" : ""}`}>{fresh ? <FlashScore value={b} /> : <CountUp value={b} decimals={2} />}</span>
    </div>
  );
}

export function LiveTug(p: Props) {
  const { a, b } = useScores(p);
  return p.final ? null : <TugBar a={a} b={b} />;
}
