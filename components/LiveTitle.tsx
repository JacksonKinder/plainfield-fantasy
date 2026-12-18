"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { isGameWindow, useLive } from "@/lib/live-client";
import { isOwnerId, useMyTeam } from "@/components/useMyTeam";

const PREFIX = /^[▲▼•] Wk \d+ · [\d.]+ [–-] [\d.]+ · /;

/** On game days, puts your team's live score in the browser tab title: "▲ Wk 15 · 128.20–101.40 · Standings". Nothing shows for other days or when no team is picked. */
export function LiveTitle({ league, week, rosters, opponents }: { league: string; week: number; rosters: Record<string, number>; opponents: Record<number, number> }) {
  const my = useMyTeam();
  const path = usePathname();
  const live = useLive(isOwnerId(my) && rosters[my] != null ? league : "");
  const mine = isOwnerId(my) ? rosters[my] : undefined;
  const opp = mine != null ? opponents[mine] : undefined;
  const a = mine != null ? live.points[mine] : undefined;
  const b = opp != null ? live.points[opp] : undefined;
  const on = a != null && b != null && live.week === week && (isGameWindow() || a + b > 0);

  useEffect(() => {
    const base = document.title.replace(PREFIX, "");
    document.title = on ? `${a! > b! ? "▲" : a! < b! ? "▼" : "•"} Wk ${week} · ${a!.toFixed(2)}–${b!.toFixed(2)} · ${base}` : base;
  }, [on, a, b, week, path]);
  return null;
}
