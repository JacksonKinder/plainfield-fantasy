"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Pills } from "./Glide";
import { useQueryState } from "./useQueryState";

type P = { pid: string; name: string; pos: string; pts: number; starts: number; owners: number; years: string };

const POS = ["All", "QB", "RB", "WR", "TE", "K", "DEF"];
const PAGE = 25;

export function PlayerSearch({ players }: { players: P[] }) {
  const router = useRouter();
  const [q, setQ] = useQueryState<string>("q", "");
  const [pos, setPos] = useQueryState<string>("pos", "All", POS);
  const [size, setSize] = useState(PAGE);
  const found = players.filter((p) => (pos === "All" || p.pos === pos) && p.name.toLowerCase().includes(q.trim().toLowerCase()));
  const shown = found.slice(0, size);
  return (
    <div>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <label className="sr-only" htmlFor="ps">
          Search players
        </label>
        <input
          id="ps"
          value={q}
          type="search"
          onChange={(e) => {
            setQ(e.target.value);
            setSize(PAGE);
          }}
          placeholder="Search by name"
          className="w-full max-w-sm rounded-md border border-chalk/20 bg-pitch px-3 py-2 text-chalk placeholder:text-fog"
        />
        <Pills
          name="players-pos"
          label="Position"
          value={pos}
          options={POS.map((p) => [p, p] as const)}
          onChange={(p) => {
            setPos(p);
            setSize(PAGE);
          }}
        />
      </div>
      <div className="mt-4 overflow-x-auto rounded-md border border-chalk/10 bg-pitch/60">
        <table className="tbl">
          <thead>
            <tr>
              <th>Player</th>
              <th className="max-sm:hidden">Years</th>
              <th className="r">Points<span className="max-sm:hidden"> as a starter</span></th>
              <th className="r">Starts</th>
              <th className="r">Owners</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((p) => (
              <tr key={p.pid} className="cursor-pointer" onClick={(e) => !(e.target as Element).closest("a") && !getSelection()?.toString() && router.push(`/players/${p.pid}`)}>
                <td>
                  <Link href={`/players/${p.pid}`} className="font-semibold hover:text-bulb">
                    {p.name}
                  </Link>{" "}
                  <span className="text-fog">{p.pos}</span>
                </td>
                <td className="num text-fog max-sm:hidden">{p.years}</td>
                <td className="r num font-semibold">{p.pts.toFixed(1)}</td>
                <td className="r num">{p.starts}</td>
                <td className="r num">{p.owners}</td>
              </tr>
            ))}
            {!shown.length && (
              <tr>
                <td colSpan={5} className="text-fog">
                  No players match. Try a shorter name or another position.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="mt-1 flex flex-wrap items-center gap-x-3 text-sm text-fog">
        {found.length > shown.length && (
          <button type="button" onClick={() => setSize(size + 50)} className="more !ml-0 !mt-0 !px-0">
            Show more
          </button>
        )}
        <p role="status" className="num py-2">
          {shown.length} of {found.length} players, most points as a starter first
        </p>
      </div>
    </div>
  );
}
