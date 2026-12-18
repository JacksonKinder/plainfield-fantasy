"use client";

import { useEffect, useState } from "react";
import { Confetti } from "@/components/Confetti";
import { isOwnerId, useMyTeam } from "@/components/useMyTeam";

/** A small confetti burst the first time you open the site after your team won a finished week. Once per week per browser. */
export function WinConfetti({ weekKey, week, winners }: { weekKey: string; week: number; winners: string[] }) {
  const my = useMyTeam();
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!isOwnerId(my) || !winners.includes(my)) return;
    try {
      const k = `pf-win-${weekKey}-${my}`;
      if (localStorage.getItem(k)) return;
      localStorage.setItem(k, "1");
      setOn(true);
      const t = setTimeout(() => setOn(false), 6000);
      return () => clearTimeout(t);
    } catch {
      // Storage blocked: skip the party rather than repeat it every visit.
    }
  }, [my, weekKey, winners]);
  if (!on) return null;
  return (
    <>
      <Confetti />
      <p role="status" className="fixed inset-x-0 top-20 z-40 mx-auto w-fit rounded-full border border-bulb bg-pitch overlay-solid px-5 py-2 font-semibold text-bulb shadow-xl">
        Your team won week {week}!
      </p>
    </>
  );
}
