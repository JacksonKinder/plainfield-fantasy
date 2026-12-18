"use client";

import { useEffect } from "react";
import { Confetti } from "@/components/Confetti";

// Full-screen "TOUCHDOWN" banner for a big score. Shows for about four seconds; a click or Escape dismisses it.
export function TdTakeover({ team, points, onDone }: { team: string; points: number; onDone: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDone, 4200);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onDone();
    window.addEventListener("keydown", esc);
    return () => {
      clearTimeout(t);
      window.removeEventListener("keydown", esc);
    };
  }, [onDone]);
  return (
    <div role="status" onClick={onDone} className="td-takeover fixed inset-0 z-[55] grid cursor-pointer place-items-center text-center">
      <Confetti />
      <div className="td-card">
        <p className="display td-word text-7xl text-bulb sm:text-9xl">Touchdown!</p>
        <p className="display mt-2 text-3xl sm:text-5xl">{team}</p>
        <p className="num mt-1 text-2xl text-fog">{points.toFixed(2)} points</p>
      </div>
    </div>
  );
}
