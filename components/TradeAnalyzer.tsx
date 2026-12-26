"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { notice, readQuery, setQuery } from "@/lib/feel";
import { CopyLink } from "./CopyLink";
import { Roll } from "./Roll";

type P = { id: string; name: string; pos: string; team: string; val: number; ppg: number; last4: number; injury: string };
type Roster = { name: string; color: string; players: P[] };

// Best starting lineup: QB1, RB2, WR2, TE1 and two FLEX (RB/WR/TE). Value is points a game.
function lineup(players: P[]) {
  const by = (pos: string) => players.filter((p) => p.pos === pos).sort((a, b) => b.val - a.val);
  const qb = by("QB").slice(0, 1), rb = by("RB").slice(0, 2), wr = by("WR").slice(0, 2), te = by("TE").slice(0, 1);
  const used = new Set([...qb, ...rb, ...wr, ...te].map((p) => p.id));
  const flex = players.filter((p) => ["RB", "WR", "TE"].includes(p.pos) && !used.has(p.id)).sort((a, b) => b.val - a.val).slice(0, 2);
  return [...qb, ...rb, ...wr, ...te, ...flex].reduce((a, p) => a + p.val, 0);
}

export function TradeAnalyzer({ rosters }: { rosters: Record<string, Roster> }) {
  const ids = Object.keys(rosters);
  const [a, setA] = useState(ids[0]);
  const [b, setB] = useState(ids[1]);
  const [give, setGive] = useState<Set<string>>(new Set());
  const [get, setGet] = useState<Set<string>>(new Set());

  // The trade lives in the address, so it survives a refresh and can be sent to the other manager.
  const read = useRef(false);
  useEffect(() => {
    const ok = (id: string | null) => (id && id in rosters ? id : null);
    const from = ok(readQuery("a")) ?? ids[0];
    const to = [ok(readQuery("b")), ids[1], ids[0]].find((x) => x && x !== from)!;
    const some = (key: string, id: string) => new Set((readQuery(key) ?? "").split(".").filter((x) => rosters[id].players.some((p) => p.id === x)));
    setA(from);
    setB(to);
    setGive(some("give", from));
    setGet(some("get", to));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!read.current) return void (read.current = true); // the first run comes before the address has been read
    const any = give.size + get.size > 0 || a !== ids[0] || b !== ids[1];
    setQuery({ a: any ? a : null, b: any ? b : null, give: [...give].join("."), get: [...get].join(".") });
  }, [a, b, give, get]); // eslint-disable-line react-hooks/exhaustive-deps

  const result = useMemo(() => {
    const A = rosters[a].players, B = rosters[b].players;
    const outA = A.filter((p) => give.has(p.id)), inA = B.filter((p) => get.has(p.id));
    const newA = [...A.filter((p) => !give.has(p.id)), ...inA];
    const newB = [...B.filter((p) => !get.has(p.id)), ...outA];
    const dA = lineup(newA) - lineup(A), dB = lineup(newB) - lineup(B);
    return { dA, dB, any: give.size + get.size > 0 };
  }, [a, b, give, get, rosters]);

  const toggle = (set: Set<string>, id: string, fn: (s: Set<string>) => void) => {
    const n = new Set(set);
    if (n.has(id)) n.delete(id);
    else n.add(id);
    fn(n);
  };
  const reset = () => {
    setGive(new Set());
    setGet(new Set());
  };
  const verdict = !result.any
    ? "Pick players on both sides to see the verdict."
    : Math.abs(result.dA - result.dB) < 0.6
      ? "Fair trade. Both lineups change by about the same amount."
      : result.dA > result.dB
        ? `${rosters[a].name} wins this one.`
        : `${rosters[b].name} wins this one.`;

  const list = (id: string, chosen: Set<string>, onToggle: (pid: string) => void) => (
    <ul className="max-h-96 overflow-y-auto rounded-md border border-chalk/10 bg-pitch/60 p-2">
      {rosters[id].players.map((p) => (
        <li key={p.id}>
          <label className={`flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 hover:bg-chalk/5 ${chosen.has(p.id) ? "bg-chalk/10" : ""}`}>
            <input type="checkbox" checked={chosen.has(p.id)} onChange={() => onToggle(p.id)} className="accent-[#ff8433]" />
            <span className="flex-1">
              {p.name} <span className="text-fog">{p.pos} · {p.team}</span>
              {p.injury && <span className="ml-2 rounded bg-loss/20 px-1.5 py-0.5 text-xs text-loss">{p.injury}</span>}
            </span>
            <span className="num text-sm text-fog">{p.val.toFixed(1)}</span>
          </label>
        </li>
      ))}
    </ul>
  );

  const select = (value: string, onChange: (v: string) => void, other: string, label: string) => (
    <label className="block">
      <span className="mb-1 block text-sm text-fog">{label}</span>
      <select value={value} onChange={(e) => { onChange(e.target.value); reset(); }} className="w-full rounded-md border border-chalk/20 bg-pitch px-3 py-2">
        {ids.filter((i) => i !== other).map((i) => (
          <option key={i} value={i}>
            {rosters[i].name}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <div className="mt-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="space-y-2">
          {select(a, setA, b, "Team A")}
          <p className="text-sm text-fog">Check the players {rosters[a].name} gives up:</p>
          {list(a, give, (pid) => toggle(give, pid, setGive))}
        </div>
        <div className="space-y-2">
          {select(b, setB, a, "Team B")}
          <p className="text-sm text-fog">Check the players {rosters[b].name} gives up:</p>
          {list(b, get, (pid) => toggle(get, pid, setGet))}
        </div>
      </div>
      <div className="mt-6 rounded-lg border border-chalk/10 bg-pitch p-5">
        <div aria-live="polite">
        <p className={result.any ? "display text-4xl" : "text-fog"}>{verdict}</p>
        {result.any && (
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {[
              [a, result.dA],
              [b, result.dB],
            ].map(([id, d]) => (
              <p key={id as string}>
                <span className="font-semibold" style={{ color: rosters[id as string].color }}>
                  {rosters[id as string].name}
                </span>
                : starting lineup changes by{" "}
                <span className={`num font-bold ${(d as number) >= 0 ? "text-win" : "text-loss"}`}>
                  <Roll value={d as number} decimals={1} plus />
                </span>{" "}
                points a game
              </p>
            ))}
          </div>
        )}
        </div>
        {result.any && (
          <div className="mt-5 flex flex-wrap gap-3">
            <CopyLink label="Copy link to this trade" />
            <button
              type="button"
              className="btn"
              onClick={() => {
                const was = [give, get] as const;
                reset();
                notice("Trade cleared.", { label: "Undo", run: () => (setGive(was[0]), setGet(was[1])) });
              }}
            >
              Clear
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
