"use client";

import Link from "next/link";
import { useState } from "react";
import type { Feed } from "@/lib/feed";
import { useMyTeam } from "./useMyTeam";

const LABEL: Record<string, string> = {
  matchup: "Matchup",
  result: "Final",
  highlight: "Highlight",
  trade: "Trade",
  move: "Move",
  injury: "Injury",
  recap: "Recap",
};

export function WhatsNewFeed({ feed, validIds }: { feed: Feed; validIds: string[] }) {
  const raw = useMyTeam();
  const id = raw && validIds.includes(raw) ? raw : null;
  const [all, setAll] = useState(false);
  const mineOnly = !!id && !all;

  const weeks = feed.weeks
    .map((w) => ({ ...w, items: mineOnly ? w.items.filter((i) => i.owners.includes(id!)) : w.items }))
    .filter((w) => w.items.length);

  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-center gap-3">
        {id ? (
          <div role="group" aria-label="Show" className="flex gap-2">
            {[
              [false, "My team"],
              [true, "Whole league"],
            ].map(([v, label]) => (
              <button
                key={String(label)}
                type="button"
                aria-pressed={all === v}
                onClick={() => setAll(v as boolean)}
                className={`rounded-full border px-4 py-1.5 text-sm font-semibold ${all === v ? "border-bulb bg-bulb text-turf" : "border-chalk/20 text-fog hover:border-chalk/60 hover:text-chalk"}`}
              >
                {label as string}
              </button>
            ))}
          </div>
        ) : (
          <p className="text-fog">
            Showing the whole league. <Link href="/me" className="text-bulb underline">Pick your team</Link> to filter it.
          </p>
        )}
      </div>

      {!weeks.length && <p className="mt-6">Nothing new for your team yet. Switch to the whole league to see everything.</p>}
      {weeks.map((w) => (
        <section key={w.week} className="mt-8">
          <h2 className="display text-3xl">{w.title}</h2>
          <ul className="mt-3 divide-y divide-chalk/10 rounded-md border border-chalk/10 bg-pitch/60">
            {w.items.map((i) => (
              <li key={i.id} className={`flex gap-3 px-4 py-2.5 ${id && i.owners.includes(id) ? "bg-bulb/10" : ""}`}>
                <span className="mt-0.5 w-20 shrink-0 text-xs font-semibold uppercase tracking-wide text-fog">{LABEL[i.kind]}</span>
                <span className="min-w-0">
                  {i.text}
                  {i.href && <> <Link href={i.href} data-plain className="text-sm text-bulb underline">Details</Link></>}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
