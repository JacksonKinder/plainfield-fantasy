import type { getModel } from "@/lib/league";
import { when } from "@/lib/format";
import { NameLink } from "@/components/ui";

type Move = ReturnType<typeof getModel>["moves"][number];

export function MoveList({ moves, empty = "No moves recorded for this season." }: { moves: Move[]; empty?: string }) {
  return (
    <ul className="mt-6 divide-y divide-chalk/10 rounded-md border border-chalk/10 bg-pitch/60">
      {moves.map((mv, i) => (
        <li key={i} className="px-4 py-3 text-[0.95rem]">
          <p className="flex flex-wrap items-center gap-2">
            <span className={`rounded px-2 py-0.5 text-xs font-bold ${mv.kind === "trade" ? "bg-bulb text-turf" : "bg-chalk/10"}`}>{mv.kind}</span>
            <span className="text-fog">
              {when(mv.when)} · week {mv.week}
            </span>
          </p>
          <div className={`mt-2 grid gap-3 ${mv.teams.length > 1 ? "sm:grid-cols-2" : ""}`}>
            {mv.teams.map((t) => (
              <div key={t.rosterId}>
                <p className="font-semibold">
                  <NameLink id={t.ownerId} />
                </p>
                {t.gets.length > 0 && <p className="text-win">+ {t.gets.join(", ")}</p>}
                {t.gives.length > 0 && <p className="text-loss">− {t.gives.join(", ")}</p>}
              </div>
            ))}
          </div>
        </li>
      ))}
      {!moves.length && <li className="px-4 py-6 text-fog">{empty}</li>}
    </ul>
  );
}

/** Moves grouped by week, in week order. */
export const movesByWeek = (moves: Move[]) => {
  const g = new Map<number, Move[]>();
  for (const mv of moves) g.set(mv.week, [...(g.get(mv.week) ?? []), mv]);
  return [...g.entries()].sort((a, b) => a[0] - b[0]);
};
