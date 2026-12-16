"use client";

import { useMemo, useState } from "react";

type P = { id: string; name: string; pos: string; ppg: number };
type HP = { n: string; p: string; g: number | null };
type Side = { who: string; gets: HP[]; gives: HP[]; net: number };
type Trade = { season: number; week: number; sides: [Side, Side] };
type Q = { pos: string; g: number };

const POS = ["QB", "RB", "WR", "TE"];
const sum = (xs: { g: number | null }[]) => xs.reduce((a, x) => a + (x.g ?? 0), 0);
const counts = (xs: { pos: string }[]) => POS.map((p) => xs.filter((x) => x.pos === p).length);
// Distance for one group of players: 2 per missing or extra player at a position, plus 1 per 3 points a game of difference.
function dist(q: Q[], h: HP[]) {
  const a = counts(q);
  const b = counts(h.map((x) => ({ pos: x.p })));
  return 2 * a.reduce((s, v, i) => s + Math.abs(v - b[i]), 0) + Math.abs(sum(q.map((x) => ({ g: x.g }))) - sum(h)) / 3;
}

function Picker({ title, chosen, taken, players, onAdd, onRemove }: { title: string; chosen: P[]; taken: P[]; players: P[]; onAdd: (p: P) => void; onRemove: (id: string) => void }) {
  const inputId = `s-${title.toLowerCase().replace(/[^a-z]+/g, "-")}`;
  const [q, setQ] = useState("");
  const hits = q.trim().length < 2 ? [] : players.filter((p) => p.name.toLowerCase().includes(q.toLowerCase()) && !chosen.some((c) => c.id === p.id) && !taken.some((c) => c.id === p.id)).slice(0, 6);
  return (
    <div className="min-w-0 rounded-md border border-chalk/10 bg-pitch/60 p-4">
      <h3 className="font-semibold">{title}</h3>
      <label className="sr-only" htmlFor={inputId}>
        Search players for {title}
      </label>
      <input
        id={inputId}
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search by name"
        className="mt-2 w-full rounded-md border border-chalk/20 bg-pitch px-3 py-2 text-chalk placeholder:text-fog"
      />
      {hits.length > 0 && (
        <ul className="mt-2 divide-y divide-chalk/10 rounded-md border border-chalk/10">
          {hits.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => {
                  onAdd(p);
                  setQ("");
                }}
                className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left hover:bg-chalk/5"
              >
                <span>
                  {p.name} <span className="text-fog">{p.pos}</span>
                </span>
                <span className="num text-fog">{p.ppg.toFixed(1)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <ul className="mt-3 space-y-1">
        {chosen.map((p) => (
          <li key={p.id} className="flex items-center justify-between gap-2">
            <span>
              {p.name} <span className="text-fog">{p.pos}</span> <span className="num text-fog">{p.ppg.toFixed(1)}</span>
            </span>
            <button type="button" onClick={() => onRemove(p.id)} className="text-sm text-fog hover:text-loss" aria-label={`Remove ${p.name}`}>
              Remove
            </button>
          </li>
        ))}
        {!chosen.length && <li className="text-sm text-fog">Nobody picked yet.</li>}
      </ul>
    </div>
  );
}

const list = (xs: HP[]) => xs.map((x) => `${x.n} (${x.p}, ${x.g === null ? "no history" : `${x.g.toFixed(1)} a game`})`).join(", ");

export function MovesTradeHistory({ players, trades }: { players: P[]; trades: Trade[] }) {
  const [give, setGive] = useState<P[]>([]);
  const [get, setGet] = useState<P[]>([]);
  const ranked = useMemo(() => {
    if (!give.length || !get.length) return [];
    const g = give.map((p) => ({ pos: p.pos, g: p.ppg }));
    const r = get.map((p) => ({ pos: p.pos, g: p.ppg }));
    return trades
      .map((t) => {
        const o = t.sides.map((s, i) => ({ i, d: dist(g, s.gives) + dist(r, s.gets) }));
        const best = o[0].d <= o[1].d ? o[0] : o[1];
        return { t, you: t.sides[best.i], other: t.sides[1 - best.i], d: best.d };
      })
      .sort((a, b) => a.d - b.d)
      .slice(0, 5);
  }, [give, get, trades]);
  const wins = ranked.filter((x) => x.you.net > x.other.net).length;
  return (
    <div className="mt-6">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Picker title="You give" chosen={give} taken={get} players={players} onAdd={(p) => setGive((x) => [...x, p])} onRemove={(id) => setGive((x) => x.filter((p) => p.id !== id))} />
        <Picker title="You get" chosen={get} taken={give} players={players} onAdd={(p) => setGet((x) => [...x, p])} onRemove={(id) => setGet((x) => x.filter((p) => p.id !== id))} />
      </div>
      {ranked.length > 0 && (
        <div className="mt-8">
          <p className="text-lg">
            In <span className="num font-semibold text-bulb">{wins}</span> of the {ranked.length} closest past trades, the side that made your kind of deal
            came out ahead.
          </p>
          <ul className="mt-4 space-y-3">
            {ranked.map((x, i) => {
              const diff = x.you.net - x.other.net;
              return (
                <li key={i} className="rounded-md border border-chalk/10 bg-pitch/60 p-4">
                  <p className="text-sm text-fog">
                    {x.t.season} week {x.t.week} <span className="num">(match distance {x.d.toFixed(1)})</span>
                  </p>
                  <p className="mt-1">
                    <strong>{x.you.who}</strong> gave {list(x.you.gives)} and got {list(x.you.gets)}.
                  </p>
                  <p className="mt-1 text-sm">
                    Rest of that season: {x.you.who} {diff > 0 ? "won" : diff < 0 ? "lost" : "tied"}{" "}
                    <span className={`num font-semibold ${diff > 0 ? "text-win" : diff < 0 ? "text-loss" : ""}`}>{Math.abs(diff / 2).toFixed(1)}</span> points (
                    <span className="num">{x.you.net.toFixed(1)}</span> net for {x.you.who}, <span className="num">{x.other.net.toFixed(1)}</span> for {x.other.who}).
                  </p>
                </li>
              );
            })}
          </ul>
        </div>
      )}
      {(!give.length || !get.length) && <p className="mt-6 text-fog">Pick at least one player on each side to see matches.</p>}
    </div>
  );
}
