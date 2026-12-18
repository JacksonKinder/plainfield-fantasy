"use client";

import { useEffect, useState } from "react";
import { isGameWindow } from "@/lib/live-client";

const ago = (ms: number) => {
  const m = Math.floor(ms / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  return h < 48 ? `${h} hr ago` : `${Math.floor(h / 24)} days ago`;
};

/** "Updated 12 min ago", turning amber when the saved league data is older than it should be (the job refreshes it hourly on game days, daily otherwise). */
export function Freshness({ at, label = "League data updated", staleMin }: { at: string; label?: string; staleMin?: number }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);
  const t = new Date(at).getTime();
  const age = now == null ? 0 : now - t;
  const stale = now != null && age > (staleMin ?? (isGameWindow() ? 90 : 30 * 60)) * 60_000;
  return (
    <span
      title={new Date(at).toLocaleString("en-US", { timeZone: "America/New_York" }) + " ET"}
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs ${stale ? "border-amber-400/60 text-amber-300" : "border-chalk/20 text-fog"}`}
    >
      <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${stale ? "bg-amber-400" : "bg-win"}`} />
      {label} {now == null ? "" : ago(age)}
      {stale && <span className="sr-only"> (older than expected)</span>}
    </span>
  );
}
