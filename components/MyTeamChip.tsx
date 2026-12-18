"use client";

import Link from "next/link";
import { useMyTeam } from "./useMyTeam";

export function MyTeamChip({ teams }: { teams: { id: string; name: string; avatar: string | null }[] }) {
  const id = useMyTeam();
  const mine = teams.find((t) => t.id === id);
  return (
    <Link
      href="/me"
      className="pointer-coarse:min-h-11 pointer-coarse:inline-flex pointer-coarse:items-center max-w-[9.5rem] truncate rounded-full border border-bulb/50 px-3 py-1 text-sm font-semibold text-bulb hover:bg-bulb hover:text-turf"
      title={mine ? "Your team" : "Choose your team"}
    >
      {mine ? (
        <span className="inline-flex items-center gap-1.5">
          {mine.avatar ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={`https://sleepercdn.com/avatars/thumbs/${mine.avatar}`} alt="" width={20} height={20} className="h-5 w-5 rounded-full object-cover" />
          ) : (
            <span aria-hidden="true">{"\u2605"}</span>
          )}
          <span className="truncate">{mine.name}</span>
        </span>
      ) : (
        "Pick your team"
      )}
    </Link>
  );
}
