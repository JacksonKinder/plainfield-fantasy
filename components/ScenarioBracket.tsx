"use client";

import { useEffect, useRef, useState } from "react";
import { notice, readQuery, setQuery } from "@/lib/feel";
import { CopyLink } from "./CopyLink";

type Slot = { ownerId: string | null; from: string | null };
type Game = { id: number; round: number; week: number; label: string; slots: Slot[]; winner: string | null };
type Params = Record<string, { m: number; sd: number }>;
type Names = Record<string, { team: string; name: string; seed: number }>;

function phi(z: number) {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989423 * Math.exp((-z * z) / 2);
  const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return z > 0 ? 1 - p : p;
}

export function ScenarioBracket({ games, params, names }: { games: Game[]; params: Params; names: Names }) {
  const [picks, setPicks] = useState<Record<number, string>>({});
  const sorted = [...games].sort((a, b) => a.round - b.round || a.id - b.id);
  // Picks live in the address as game-seed pairs, so a bracket survives a refresh and can be shared.
  const read = useRef(false);
  useEffect(() => {
    const bySeed = new Map(Object.entries(names).map(([id, n]) => [String(n.seed), id]));
    const got: Record<number, string> = {};
    for (const part of (readQuery("picks") ?? "").split(".")) {
      const [game, seed] = part.split("-");
      const id = bySeed.get(seed);
      if (id && games.some((g) => String(g.id) === game && !g.winner)) got[Number(game)] = id;
    }
    setPicks(got);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!read.current) return void (read.current = true); // the first run comes before the address has been read
    setQuery({ picks: Object.entries(picks).map(([g, id]) => `${g}-${names[id].seed}`).join(".") });
  }, [picks]); // eslint-disable-line react-hooks/exhaustive-deps

  // A pick only counts while that team is still in the game: changing an earlier round can knock it out.
  const winnerOf = (g: Game, a: string | null, b: string | null) => g.winner ?? (picks[g.id] === a || picks[g.id] === b ? picks[g.id] : undefined);
  const result = (gid: number): { w: string; l: string } | null => {
    const g = games.find((x) => x.id === gid)!;
    const a = resolve(g.slots[0]), b = resolve(g.slots[1]);
    if (!a || !b) return null;
    const w = winnerOf(g, a, b);
    return w ? { w, l: w === a ? b : a } : null;
  };
  function resolve(s: Slot): string | null {
    if (s.ownerId) return s.ownerId;
    const mt = s.from?.match(/(Winner|Loser) of game (\d+)/);
    if (!mt) return null;
    const r = result(Number(mt[2]));
    return r ? (mt[1] === "Winner" ? r.w : r.l) : null;
  }
  const prob = (a: string, b: string) => {
    const A = params[a], B = params[b];
    return phi((A.m - B.m) / Math.sqrt(A.sd ** 2 + B.sd ** 2));
  };
  let path = 1;
  let chosen = 0;
  for (const g of sorted) {
    const a = resolve(g.slots[0]), b = resolve(g.slots[1]);
    const w = winnerOf(g, a, b);
    if (a && b && w && !g.winner) {
      path *= w === a ? prob(a, b) : 1 - prob(a, b);
      chosen++;
    }
  }
  const champ = games.find((g) => g.label === "Championship");
  const champion = champ ? (result(champ.id)?.w ?? null) : null;

  return (
    <div className="mt-6">
      <div className="mb-4 flex min-h-11 flex-wrap items-center gap-3">
        <p aria-live="polite" className="text-fog">
          {chosen > 0 ? (
            <>
              Chance of this exact path: <span className="num font-bold text-bulb">{(path * 100).toFixed(1)}%</span>
              {champion && champion in names && (
                <>
                  {" "}
                  · Champion: <span className="font-bold text-chalk">{names[champion].team}</span>
                </>
              )}
            </>
          ) : (
            "Click a team to pick the winner of each game."
          )}
        </p>
        {chosen > 0 && (
          <span className="flex flex-wrap gap-3 sm:ml-auto">
            <CopyLink label="Copy link to this bracket" />
            <button
              type="button"
              className="btn"
              onClick={() => {
                const was = picks;
                setPicks({});
                notice("Picks cleared.", { label: "Undo", run: () => setPicks(was) });
              }}
            >
              Clear picks
            </button>
          </span>
        )}
      </div>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {[...new Set(sorted.map((g) => g.round))].map((r) => (
          <div key={r}>
            <h3 className="mb-2 font-semibold">{sorted.find((g) => g.round === r && !/place/.test(g.label))?.label ?? "Consolation"}</h3>
            <ul className="space-y-3">
              {sorted
                .filter((g) => g.round === r)
                .map((g) => {
                  const a = resolve(g.slots[0]), b = resolve(g.slots[1]);
                  const w = winnerOf(g, a, b);
                  return (
                    <li key={g.id} className="rounded-md border border-chalk/10 bg-pitch/60">
                      {/place/.test(g.label) && <p className="border-b border-chalk/10 px-3 py-1 text-xs text-fog">{g.label}</p>}
                      {[a, b].map((id, i) => (
                        <button
                          key={i}
                          type="button"
                          disabled={!id || !!g.winner || !a || !b}
                          onClick={() => id && setPicks((p) => ({ ...p, [g.id]: id }))}
                          aria-pressed={w === id}
                          className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-left disabled:cursor-default ${i === 0 ? "border-b border-chalk/10" : ""} ${w === id ? "bg-chalk/15" : w ? "opacity-50" : "hover:bg-chalk/5"}`}
                        >
                          <span className="truncate">
                            {id ? (
                              <>
                                <span className="num mr-2 text-fog">{names[id].seed}</span>
                                {names[id].team}
                              </>
                            ) : (
                              <span className="text-fog">{g.slots[i].from ?? "TBD"}</span>
                            )}
                          </span>
                          {id && a && b && <span className="num text-sm text-fog">{((i === 0 ? prob(a, b) : 1 - prob(a, b)) * 100).toFixed(0)}%</span>}
                        </button>
                      ))}
                    </li>
                  );
                })}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
