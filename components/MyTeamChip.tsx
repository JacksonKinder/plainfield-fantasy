"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { move } from "@/lib/feel";
import { useMyTeam } from "./useMyTeam";

export function MyTeamChip({ teams }: { teams: { id: string; name: string; avatar: string | null }[] }) {
  const id = useMyTeam();
  const mine = teams.find((t) => t.id === id);
  // One pulse when the pick changes, so it is clear where it went.
  const chip = useRef<HTMLAnchorElement>(null);
  const before = useRef<string | null | undefined>(undefined);
  useEffect(() => {
    if (before.current !== undefined && id && before.current !== id) move(chip.current, [{ transform: "scale(1)" }, { transform: "scale(1.14)" }, { transform: "scale(1)" }], 420);
    before.current = id;
  }, [id]);
  return (
    <Link
      ref={chip}
      href="/me"
      aria-label={mine ? `Your team: ${mine.name}` : undefined}
      className={`bar-btn max-w-[10rem] !text-bulb ${mine ? "max-sm:!px-2.5" : ""}`}
    >
      {mine ? (
        <span className="inline-flex min-w-0 items-center gap-1.5">
          {mine.avatar ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={`https://sleepercdn.com/avatars/thumbs/${mine.avatar}`} alt="" width={22} height={22} className="h-[22px] w-[22px] shrink-0 rounded-full object-cover" />
          ) : (
            <span aria-hidden="true">{"\u2605"}</span>
          )}
          <span className="truncate max-sm:hidden">{mine.name}</span>
        </span>
      ) : (
        "Pick your team"
      )}
    </Link>
  );
}
