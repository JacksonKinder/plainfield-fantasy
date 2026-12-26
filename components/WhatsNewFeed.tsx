"use client";

import Link from "next/link";
import type { Feed } from "@/lib/feed";
import { Pills } from "./Glide";
import { useMyTeam } from "./useMyTeam";
import { useQueryState } from "./useQueryState";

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
  const [show, setShow] = useQueryState<"mine" | "all">("show", "mine", ["mine", "all"]);
  const mineOnly = !!id && show === "mine";

  const weeks = feed.weeks
    .map((w) => ({ ...w, items: mineOnly ? w.items.filter((i) => i.owners.includes(id!)) : w.items }))
    .filter((w) => w.items.length);

  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-center gap-3">
        {id ? (
          <Pills name="feed" label="Show" value={show} onChange={setShow} options={[["mine", "My team"], ["all", "Whole league"]]} />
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
            {w.items.map((i) => {
              const row = (
                <>
                  <span className="w-20 shrink-0 text-sm text-fog">{LABEL[i.kind]}</span>
                  <span className="min-w-0 flex-1">{i.text}</span>
                </>
              );
              const mine = id && !mineOnly && i.owners.includes(id) ? "bg-chalk/7" : "";
              return (
                <li key={i.id} className={mine}>
                  {i.href ? (
                    <Link href={i.href} data-plain className="flex gap-3 px-4 py-2.5 hover:bg-chalk/10">
                      {row}
                      <span aria-hidden="true" className="text-fog">&#8250;</span>
                    </Link>
                  ) : (
                    <div className="flex gap-3 px-4 py-2.5">{row}</div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
