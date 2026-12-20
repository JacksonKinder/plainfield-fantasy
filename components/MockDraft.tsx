"use client";

import { useMemo, useState } from "react";
import { managerPick, rng, shuffle, usesDna, type Bot } from "@/lib/bots";

type B = { name: string; pos: string; team: string; adp: number };
type Pick = B & { why?: string };
const TEAMS = 12;
const ROUNDS = 15;

function owner(pick: number) {
  // Snake draft: pick is 0-based overall. Returns the 0-based draft slot.
  const round = Math.floor(pick / TEAMS);
  const i = pick % TEAMS;
  return round % 2 === 0 ? i : TEAMS - 1 - i;
}

export function MockDraft({ board, year, bots, me: defaultMe, noDef }: { board: B[]; year: number; bots: Bot[]; me: string; noDef: boolean }) {
  const [slot, setSlot] = useState(5);
  const [picks, setPicks] = useState<Pick[]>([]);
  const [seed, setSeed] = useState(1);
  const [mode, setMode] = useState<"generic" | "managers">("generic");
  const [me, setMe] = useState(defaultMe);
  const [orderSeed, setOrderSeed] = useState(1);
  const ids = useMemo(() => bots.map((b) => b.id).sort(), [bots]);
  const [order, setOrder] = useState(() => shuffle(ids, 1));
  // Picks stay empty after starting from slot 1 (you pick first), so track the start on its own.
  const [started, setStarted] = useState(false);
  const byId = useMemo(() => new Map(bots.map((b) => [b.id, b])), [bots]);
  const managers = mode === "managers";
  const mySlot = managers ? order.indexOf(me) : slot;
  const total = TEAMS * ROUNDS;
  const taken = new Set(picks.map((p) => p.name));
  const avail = useMemo(() => board.filter((p) => !taken.has(p.name)), [board, picks]); // eslint-disable-line react-hooks/exhaustive-deps
  const done = picks.length >= total;
  const onClock = picks.length < total ? owner(picks.length) : -1;
  const mine = picks.map((p, i) => ({ p, i })).filter(({ i }) => owner(i) === mySlot);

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

  // Generic mode returns botPick unchanged. Manager mode drafts from the slot owner's draft DNA (lib/bots.ts).
  function pickFor(draftSlot: number, soFar: Pick[]): Pick {
    if (!managers) return botPick(draftSlot, soFar);
    const bot = byId.get(order[draftSlot])!;
    if (!usesDna(bot)) return { ...botPick(draftSlot, soFar), why: `drafts like a generic bot (only ${bot.drafts} draft${bot.drafts === 1 ? "" : "s"} on record)` };
    const own = soFar.filter((_, i) => owner(i) === draftSlot);
    const round = Math.floor(soFar.length / TEAMS) + 1;
    const r = rng(seed * 1000 + soFar.length)();
    const { player, why } = managerPick(board, new Set(soFar.map((p) => p.name)), own, round, bot, r, noDef);
    return { ...player, why };
  }

  function advance(list: Pick[]) {
    let cur = list;
    while (cur.length < total && owner(cur.length) !== mySlot) cur = [...cur, pickFor(owner(cur.length), cur)];
    return cur;
  }

  function start(newSlot: number) {
    setSlot(newSlot);
    setSeed((s) => s + 1);
    setStarted(true);
    let cur: Pick[] = [];
    while (cur.length < total && owner(cur.length) !== newSlot) cur = [...cur, pickFor(owner(cur.length), cur)];
    setPicks(cur);
  }
  function choose(p: B) {
    if (onClock !== mySlot || done) return;
    setPicks(advance([...picks, p]));
  }

  function setup(next: { mode?: "generic" | "managers"; me?: string; order?: string[] }) {
    if (next.mode) setMode(next.mode);
    if (next.me) setMe(next.me);
    if (next.order) setOrder(next.order);
    setPicks([]);
    setStarted(false);
  }
  function moveMe(to: number) {
    const o = [...order];
    const from = o.indexOf(me);
    [o[from], o[to]] = [o[to], o[from]];
    setup({ order: o });
  }
  function reshuffle() {
    setOrderSeed(orderSeed + 1);
    setup({ order: shuffle(ids, orderSeed + 1) });
  }
  const nameAt = (s: number) => (order[s] === me ? `You (${byId.get(me)?.name})` : byId.get(order[s])?.name ?? "");
  const colorAt = (s: number) => byId.get(order[s])?.color;
  const pickNo = (i: number) => `${Math.floor(i / TEAMS) + 1}.${String((i % TEAMS) + 1).padStart(2, "0")}`;

  const [pos, setPos] = useState("All");
  const shown = avail.filter((p) => pos === "All" || p.pos === pos).slice(0, 40);

  return (
    <div className="mt-6">
      <div className="mb-4">
        <span className="mb-1 block text-sm text-fog">Bots draft like</span>
        <div className="flex gap-1">
          {(
            [
              ["generic", "Generic bots"],
              ["managers", "Real managers"],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              aria-pressed={mode === k}
              onClick={() => mode !== k && setup({ mode: k })}
              className={`rounded-full border px-4 py-1.5 text-sm font-semibold ${mode === k ? "border-bulb bg-bulb text-turf" : "border-chalk/20 text-fog"}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="flex flex-wrap items-end gap-4">
        {managers && (
          <label>
            <span className="mb-1 block text-sm text-fog">You are</span>
            <select value={me} onChange={(e) => setup({ me: e.target.value })} className="max-w-full rounded-md border border-chalk/20 bg-pitch px-3 py-2">
              {ids.map((id) => (
                <option key={id} value={id}>
                  {byId.get(id)!.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <label>
          <span className="mb-1 block text-sm text-fog">Your draft slot</span>
          <select
            value={mySlot}
            onChange={(e) => (managers ? moveMe(Number(e.target.value)) : setSlot(Number(e.target.value)))}
            className="rounded-md border border-chalk/20 bg-pitch px-3 py-2"
          >
            {Array.from({ length: TEAMS }, (_, i) => (
              <option key={i} value={i}>
                Pick {i + 1}
              </option>
            ))}
          </select>
        </label>
        {managers && (
          <button type="button" onClick={reshuffle} className="rounded-full border border-chalk/20 px-5 py-2 font-semibold text-chalk hover:border-chalk/60">
            Shuffle order
          </button>
        )}
        <button type="button" onClick={() => start(mySlot)} className="rounded-full bg-bulb px-5 py-2 font-bold text-turf">
          {started ? "Restart draft" : "Start mock draft"}
        </button>
        <p className="text-fog">
          {!started ? `Using ${year} ADP as the board.` : done ? "Draft complete." : `Round ${Math.floor(picks.length / TEAMS) + 1}, pick ${picks.length + 1}. ${onClock === mySlot ? "You are on the clock." : ""}`}
        </p>
      </div>

      {managers && (
        <div className="mt-4">
          <p className="mb-2 text-sm text-fog">Draft order (round 1; it snakes back every round)</p>
          <ol className="flex flex-wrap gap-2 text-sm">
            {order.map((id, s) => (
              <li key={id} className={`rounded-full border px-3 py-1 ${id === me ? "border-bulb" : "border-chalk/15"}`}>
                <span className="num mr-1.5 text-fog">{s + 1}</span>
                <span className="font-semibold" style={{ color: byId.get(id)!.color }}>
                  {id === me ? `You (${byId.get(id)!.name})` : byId.get(id)!.name}
                </span>
                {id !== me && !usesDna(byId.get(id)!) && <span className="ml-1.5 text-fog">generic, fewer than 2 drafts</span>}
              </li>
            ))}
          </ol>
        </div>
      )}

      {started && (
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
                    disabled={onClock !== mySlot || done}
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
            {managers && (
              <>
                <h3 className="mt-6 mb-2 font-semibold text-bulb">Pick by pick</h3>
                <ol className="max-h-[22rem] space-y-2 overflow-y-auto rounded-md border border-chalk/10 bg-pitch/60 p-3 text-sm">
                  {picks
                    .map((p, i) => ({ p, i }))
                    .reverse()
                    .map(({ p, i }) => (
                      <li key={i}>
                        <span className="num mr-2 text-fog">{pickNo(i)}</span>
                        <span className="font-semibold" style={{ color: colorAt(owner(i)) }}>
                          {nameAt(owner(i))}
                        </span>
                        : {p.name} <span className="text-fog">{p.pos}</span>
                        {p.why && <span className="block pl-10 text-fog">{p.why}</span>}
                      </li>
                    ))}
                </ol>
              </>
            )}
          </div>
        </div>
      )}

      {managers && started && (
        <div className="mt-8">
          <h3 className="mb-2 font-semibold text-bulb">Draft board</h3>
          <div className="overflow-x-auto rounded-md border border-chalk/10 bg-pitch/60">
            <table className="tbl text-xs">
              <thead>
                <tr>
                  <th>Round</th>
                  {order.map((id, s) => (
                    <th key={id} className={s === mySlot ? "bg-bulb/10" : ""} style={{ color: colorAt(s) }}>
                      {nameAt(s)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: ROUNDS }, (_, r) => (
                  <tr key={r}>
                    <td className="num text-fog">{r + 1}</td>
                    {order.map((id, s) => {
                      const i = r * TEAMS + (r % 2 === 0 ? s : TEAMS - 1 - s);
                      const p = picks[i];
                      return (
                        <td key={id} className={`min-w-[7.5rem] ${s === mySlot ? "bg-bulb/10" : ""} ${i === picks.length && !done ? "outline outline-1 outline-bulb" : ""}`}>
                          {p ? (
                            <>
                              {p.name} <span className="text-fog">{p.pos}</span>
                            </>
                          ) : (
                            <span className="text-fog/40">{pickNo(i)}</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
