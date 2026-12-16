"use client";

import { useMemo, useState } from "react";

type B = { name: string; pos: string; team: string; adp: number };
const TEAMS = 12;
const ROUNDS = 15;

function owner(pick: number) {
  // Snake draft: pick is 0-based overall. Returns the 0-based draft slot.
  const round = Math.floor(pick / TEAMS);
  const i = pick % TEAMS;
  return round % 2 === 0 ? i : TEAMS - 1 - i;
}

export function MockDraft({ board, year }: { board: B[]; year: number }) {
  const [slot, setSlot] = useState(5);
  const [picks, setPicks] = useState<B[]>([]);
  const [seed, setSeed] = useState(1);
  const total = TEAMS * ROUNDS;
  const taken = new Set(picks.map((p) => p.name));
  const avail = useMemo(() => board.filter((p) => !taken.has(p.name)), [board, picks]); // eslint-disable-line react-hooks/exhaustive-deps
  const done = picks.length >= total;
  const onClock = picks.length < total ? owner(picks.length) : -1;
  const mine = picks.map((p, i) => ({ p, i })).filter(({ i }) => owner(i) === slot);

  // Bots take one of the best few players left by ADP, with caps so they do not build silly rosters.
  function botPick(draftSlot: number, soFar: B[]): B {
    const own = soFar.filter((_, i) => owner(i) === draftSlot);
    const count = (pos: string) => own.filter((p) => p.pos === pos).length;
    const round = Math.floor(soFar.length / TEAMS) + 1;
    const pool = board.filter((p) => !soFar.some((s) => s.name === p.name)).filter((p) => {
      if (p.pos === "K" || p.pos === "DEF") return round >= 12 && count(p.pos) === 0;
      if (p.pos === "QB") return count("QB") < 2 && (count("QB") === 0 || round >= 6);
      if (p.pos === "TE") return count("TE") < 2;
      return true;
    });
    const k = Math.min(pool.length, 4);
    const r = Math.abs(Math.sin(soFar.length * 12.9898 + seed * 78.233)) * 43758.5453;
    const weights = [0.55, 0.25, 0.13, 0.07].slice(0, k);
    let x = (r % 1) * weights.reduce((a, b) => a + b, 0);
    for (let j = 0; j < k; j++) {
      x -= weights[j];
      if (x <= 0) return pool[j];
    }
    return pool[0];
  }

  function advance(list: B[]) {
    let cur = list;
    while (cur.length < total && owner(cur.length) !== slot) cur = [...cur, botPick(owner(cur.length), cur)];
    return cur;
  }

  function start(newSlot: number) {
    setSlot(newSlot);
    setSeed((s) => s + 1);
    let cur: B[] = [];
    while (cur.length < total && owner(cur.length) !== newSlot) cur = [...cur, botPick(owner(cur.length), cur)];
    setPicks(cur);
  }
  function choose(p: B) {
    if (onClock !== slot || done) return;
    setPicks(advance([...picks, p]));
  }

  const [pos, setPos] = useState("All");
  const shown = avail.filter((p) => pos === "All" || p.pos === pos).slice(0, 40);

  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-end gap-4">
        <label>
          <span className="mb-1 block text-sm text-fog">Your draft slot</span>
          <select value={slot} onChange={(e) => setSlot(Number(e.target.value))} className="rounded-md border border-chalk/20 bg-pitch px-3 py-2">
            {Array.from({ length: TEAMS }, (_, i) => (
              <option key={i} value={i}>
                Pick {i + 1}
              </option>
            ))}
          </select>
        </label>
        <button type="button" onClick={() => start(slot)} className="rounded-full bg-bulb px-5 py-2 font-bold text-turf">
          {picks.length ? "Restart draft" : "Start mock draft"}
        </button>
        <p className="text-fog">
          {picks.length === 0 ? `Using ${year} ADP as the board.` : done ? "Draft complete." : `Round ${Math.floor(picks.length / TEAMS) + 1}, pick ${picks.length + 1}. ${onClock === slot ? "You are on the clock." : ""}`}
        </p>
      </div>

      {picks.length > 0 && (
        <div className="mt-6 grid gap-6 lg:grid-cols-[1.2fr_1fr]">
          <div>
            <div className="mb-2 flex gap-1">
              {["All", "QB", "RB", "WR", "TE", "K"].map((p) => (
                <button key={p} type="button" aria-pressed={pos === p} onClick={() => setPos(p)} className={`rounded-full border px-3 py-1 text-sm font-semibold ${pos === p ? "border-bulb bg-bulb text-turf" : "border-chalk/20 text-fog"}`}>
                  {p}
                </button>
              ))}
            </div>
            <ul className="max-h-[28rem] space-y-1 overflow-y-auto rounded-md border border-chalk/10 bg-pitch/60 p-2">
              {shown.map((p) => (
                <li key={p.name}>
                  <button
                    type="button"
                    disabled={onClock !== slot || done}
                    onClick={() => choose(p)}
                    className="flex w-full items-center justify-between rounded px-3 py-2 text-left hover:bg-bulb/15 disabled:opacity-50"
                  >
                    <span>
                      {p.name} <span className="text-fog">{p.pos} · {p.team}</span>
                    </span>
                    <span className="num text-sm text-fog">ADP {p.adp.toFixed(1)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="mb-2 font-semibold text-bulb">Your team</h3>
            <ol className="space-y-1 rounded-md border border-chalk/10 bg-pitch/60 p-3">
              {mine.map(({ p, i }) => (
                <li key={i} className="flex justify-between text-sm">
                  <span>
                    <span className="num mr-2 text-fog">{Math.floor(i / TEAMS) + 1}.{String((i % TEAMS) + 1).padStart(2, "0")}</span>
                    {p.name} <span className="text-fog">{p.pos}</span>
                  </span>
                  <span className="num text-fog">{p.adp.toFixed(0)}</span>
                </li>
              ))}
              {!mine.length && <li className="text-fog">Make your first pick.</li>}
            </ol>
          </div>
        </div>
      )}
    </div>
  );
}
