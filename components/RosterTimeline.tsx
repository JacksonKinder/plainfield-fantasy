"use client";

import { useEffect, useRef, useState } from "react";
import type { HistoryFrame, RosterHistory } from "@/lib/roster-history";
import { f2 } from "@/lib/format";

const SHORT: Record<string, string> = { "Wild card": "WC", Semifinals: "Semi", Championship: "Final", "Third place": "3rd", "Fifth place": "5th", Consolation: "Cons" };
const chipText = (f: HistoryFrame) => (f.week === 0 ? "Draft" : SHORT[f.label] ?? String(f.week));
const tone = (f: HistoryFrame) =>
  f.result?.outcome === "W" ? "border-win/50 bg-win/15 text-win" : f.result?.outcome === "L" ? "border-loss/50 bg-loss/15 text-loss" : "border-chalk/20 text-fog";
const outcomeWord = { W: "win", L: "loss", T: "tie" } as const;

// New players slide in and glow. Only when the visitor has not asked for less motion; the orange tint stays either way.
const css = `
@keyframes rt-in { from { opacity: 0; transform: translateX(-18px); } }
@keyframes rt-glow { from { background: rgb(255 132 51 / 0.4); } }
@media (prefers-reduced-motion: no-preference) {
  table.tbl tbody tr.rt-new { animation: rt-in 420ms cubic-bezier(0.22, 1, 0.36, 1) backwards, rt-glow 1.4s ease-out; }
}
`;

function resultLine(f: HistoryFrame) {
  const r = f.result;
  if (!r) return <p className="mt-2 text-lg">Drafted {f.picks.length} players.</p>;
  const score = `${f2(r.pts)} to ${f2(r.oppPts)}`;
  const text = r.outcome === "W" ? `Beat ${r.oppTeam} ${score}.` : r.outcome === "L" ? `Lost to ${r.oppTeam} ${score}.` : `Tied ${r.oppTeam} ${score}.`;
  return <p className={`num mt-2 text-lg font-semibold ${r.outcome === "W" ? "text-win" : r.outcome === "L" ? "text-loss" : ""}`}>{text}</p>;
}

/** One team's season as a timeline: draft day, then every game, with the roster and the moves that changed it. */
export function RosterTimeline({ history }: { history: RosterHistory }) {
  const { frames, players } = history;
  const last = frames.length - 1;
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [calm, setCalm] = useState(false);
  const strip = useRef<HTMLDivElement>(null);
  const go = (n: number) => {
    setPlaying(false);
    setI(Math.max(0, Math.min(last, n)));
  };

  useEffect(() => {
    setCalm(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  // Play steps one frame about every 1.5 seconds and stops on the last one.
  useEffect(() => {
    if (!playing) return;
    if (i >= last) return setPlaying(false);
    const t = setTimeout(() => setI((v) => v + 1), 1500);
    return () => clearTimeout(t);
  }, [playing, i, last]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Leave typing, shortcuts and open dialogs (like site search) alone. The slider handles its own arrow keys.
      if (e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return;
      const el = e.target as HTMLElement | null;
      if (el && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName))) return;
      if (document.querySelector('[role="dialog"]')) return;
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      e.preventDefault();
      setPlaying(false);
      setI((v) => Math.max(0, Math.min(last, v + (e.key === "ArrowRight" ? 1 : -1))));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [last]);

  // Keep the current week's chip in view.
  useEffect(() => {
    const box = strip.current;
    const el = box?.querySelector<HTMLElement>(`[data-i="${i}"]`);
    if (!box || !el) return;
    box.scrollTo({ left: el.offsetLeft - box.clientWidth / 2 + el.offsetWidth / 2, behavior: calm ? "auto" : "smooth" });
  }, [i, calm]);

  const f = frames[i];
  const name = (pid: string) => players[pid]?.name ?? `Player ${pid}`;
  const pos = (pid: string) => players[pid]?.pos ?? "";
  const isNew = new Set(f.arrived);
  const toggle = () => {
    if (playing) return setPlaying(false);
    if (i >= last) setI(0);
    setPlaying(true);
  };
  const btn = "min-h-11 rounded-full border border-chalk/20 px-4 text-sm font-semibold text-fog hover:border-chalk/60 hover:text-chalk disabled:opacity-40";

  return (
    <section aria-label="Roster timeline" data-no-swipe>
      <style>{css}</style>
      <div ref={strip} className="relative overflow-x-auto pb-2">
        <ol className="flex w-max gap-1.5">
          {frames.map((x, k) => (
            <li key={x.week} className="flex items-center gap-1.5">
              {x.bye && <span className="rounded-full border border-dashed border-chalk/25 px-2.5 py-1 text-xs text-fog">Bye</span>}
              <button
                type="button"
                data-i={k}
                onClick={() => go(k)}
                aria-current={k === i ? "step" : undefined}
                aria-label={`${x.week === 0 ? "Draft day" : `Week ${x.week}${x.label !== `Week ${x.week}` ? `, ${x.label}` : ""}`}${x.result ? `, ${outcomeWord[x.result.outcome]}` : ""}`}
                className={`num min-h-11 min-w-11 rounded-full border px-3 text-sm font-semibold ${k === i ? "border-chalk bg-chalk text-turf" : `${tone(x)} hover:border-chalk/60`}`}
              >
                {chipText(x)}
              </button>
            </li>
          ))}
        </ol>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => go(i - 1)} disabled={i === 0} className={btn}>
          Prev
        </button>
        <button type="button" onClick={toggle} className="min-h-11 min-w-24 rounded-full bg-bulb px-5 font-bold text-turf">
          {playing ? "Pause" : i >= last ? "Replay" : "Play"}
        </button>
        <button type="button" onClick={() => go(i + 1)} disabled={i === last} className={btn}>
          Next
        </button>
        <label className="flex min-w-40 flex-1 items-center">
          <span className="sr-only">Pick a week</span>
          <input type="range" min={0} max={last} value={i} onChange={(e) => go(Number(e.target.value))} className="h-11 w-full accent-[#ff8433]" />
        </label>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[3fr_2fr]">
        <div className="rounded-xl border border-chalk/10 bg-pitch p-4 sm:p-5 lg:order-2">
          <div aria-live="polite">
            <p className="num text-sm text-fog">
              {history.year}
              {f.week > 0 && f.label !== `Week ${f.week}` ? ` · week ${f.week}` : ""}
            </p>
            <h2 className="display mt-1 text-4xl text-bulb sm:text-5xl">{f.label}</h2>
            {f.bye && <p className="mt-1 text-sm text-fog">After a first-round bye.</p>}
            {resultLine(f)}
          </div>
          <div className="mt-4 border-t border-chalk/10 pt-4">
            <p className="font-semibold">What changed</p>
            {f.week === 0 ? (
              <p className="mt-1 text-sm text-fog">Every pick, in the order it was made.</p>
            ) : f.moves.length ? (
              <ul className="mt-1 space-y-1.5 text-sm">
                {f.moves.map((mv, k) => (
                  <li key={k}>
                    <span className="mr-1.5 rounded bg-chalk/10 px-1.5 py-0.5 text-xs text-fog">{mv.kind}</span>
                    {mv.text}
                  </li>
                ))}
              </ul>
            ) : (
              !f.arrived.length && !f.left.length && <p className="mt-1 text-sm text-fog">No moves. Same roster as {i === 1 ? "on draft day" : "the last game"}.</p>
            )}
            {f.arrived.length > 0 && (
              <p className="mt-3 text-sm">
                <span className="font-semibold text-bulb">In:</span> {f.arrived.map(name).join(", ")}
              </p>
            )}
            {f.left.length > 0 && (
              <p className="mt-1 text-sm">
                <span className="font-semibold text-loss">Out:</span> <span className="text-fog">{f.left.map(name).join(", ")}</span>
              </p>
            )}
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-chalk/10 bg-pitch/60 lg:order-1">
          {f.week === 0 ? (
            <table className="tbl">
              <thead>
                <tr>
                  <th>Round</th>
                  <th>Player</th>
                  <th className="r">Pick</th>
                </tr>
              </thead>
              <tbody>
                {f.picks.map((p) => (
                  <tr key={p.pid}>
                    <td className="num text-fog">{p.round}</td>
                    <td className="whitespace-normal">
                      <span className="font-semibold">{name(p.pid)}</span> <span className="text-sm text-fog">{pos(p.pid)}</span>
                    </td>
                    <td className="r num text-fog">{p.pick}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <>
              <table className="tbl">
                <thead>
                  <tr>
                    <th>Slot</th>
                    <th>Starter</th>
                    <th className="r">Points</th>
                  </tr>
                </thead>
                <tbody>
                  {f.lineup.map((s, k) => (
                    <tr key={s.pid ?? `empty-${k}`} className={s.pid && isNew.has(s.pid) ? "rt-new bg-bulb/10" : ""}>
                      <td className="text-sm text-fog">{s.slot}</td>
                      <td className="whitespace-normal">
                        {s.pid ? (
                          <>
                            <span className="font-semibold">{name(s.pid)}</span> <span className="text-sm text-fog">{pos(s.pid)}</span>
                            {isNew.has(s.pid) && <span className="ml-2 rounded bg-bulb px-1.5 py-0.5 text-xs font-bold text-turf">New</span>}
                          </>
                        ) : (
                          <span className="text-fog">Empty</span>
                        )}
                      </td>
                      <td className="r num">{f2(s.pts)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td colSpan={2} className="font-semibold">
                      Total
                    </td>
                    <td className="r num font-bold">{f2(f.result?.pts ?? 0)}</td>
                  </tr>
                </tfoot>
              </table>
              <table className="tbl mt-2">
                <thead>
                  <tr>
                    <th>Bench</th>
                    <th className="r">Points</th>
                  </tr>
                </thead>
                <tbody>
                  {f.bench.map((b) => (
                    <tr key={b.pid} className={isNew.has(b.pid) ? "rt-new bg-bulb/10" : ""}>
                      <td className="whitespace-normal">
                        <span className="font-semibold">{name(b.pid)}</span> <span className="text-sm text-fog">{pos(b.pid)}</span>
                        {isNew.has(b.pid) && <span className="ml-2 rounded bg-bulb px-1.5 py-0.5 text-xs font-bold text-turf">New</span>}
                      </td>
                      <td className="r num text-fog">{f2(b.pts)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
