"use client";

import Link from "next/link";
import { useState } from "react";

type P = { pid: string; name: string; pos: string; pts: number; starts: number; owners: number; years: string };

export function PlayerSearch({ players }: { players: P[] }) {
  const [q, setQ] = useState("");
  const [pos, setPos] = useState("All");
  const shown = players
    .filter((p) => (pos === "All" || p.pos === pos) && p.name.toLowerCase().includes(q.toLowerCase()))
    .slice(0, 120);
  return (
    <div>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <label className="sr-only" htmlFor="ps">
          Search players
        </label>
        <input
          id="ps"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search by name"
          className="w-full max-w-sm rounded-md border border-chalk/20 bg-pitch px-3 py-2 text-chalk placeholder:text-fog"
        />
        <div className="flex gap-1">
          {["All", "QB", "RB", "WR", "TE", "K", "DEF"].map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPos(p)}
              aria-pressed={pos === p}
              className={`rounded-full border px-3 py-1 text-sm font-semibold ${pos === p ? "border-bulb bg-bulb text-turf" : "border-chalk/20 text-fog hover:text-chalk"}`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-4 overflow-x-auto rounded-md border border-chalk/10 bg-pitch/60">
        <table className="tbl">
          <thead>
            <tr>
              <th>Player</th>
              <th>Years</th>
              <th className="r">Points as a starter</th>
              <th className="r">Starts</th>
              <th className="r">Owners</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((p) => (
              <tr key={p.pid}>
                <td>
                  <Link href={`/players/${p.pid}`} className="font-semibold hover:text-bulb">
                    {p.name}
                  </Link>{" "}
                  <span className="text-fog">{p.pos}</span>
                </td>
                <td className="num text-fog">{p.years}</td>
                <td className="r num font-semibold">{p.pts.toFixed(1)}</td>
                <td className="r num">{p.starts}</td>
                <td className="r num">{p.owners}</td>
              </tr>
            ))}
            {!shown.length && (
              <tr>
                <td colSpan={5} className="text-fog">
                  No players match.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-sm text-fog">Showing up to 120 players, sorted by points scored as a starter.</p>
    </div>
  );
}
