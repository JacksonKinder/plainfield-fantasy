"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

type Slide = { kicker: string; big: string; text: string; tone: "gold" | "win" | "loss" | "plain" };

const SLIDE_MS = 5000;
const TONE = { gold: "text-bulb", win: "text-win", loss: "text-loss", plain: "text-chalk" } as const;

export function KeepsakeReel({ year, slides, exitHref }: { year: number; slides: Slide[]; exitHref: string }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const last = slides.length - 1;

  useEffect(() => {
    const q = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(q.matches);
    if (q.matches) setPaused(true);
    const on = (e: MediaQueryListEvent) => {
      setReduced(e.matches);
      if (e.matches) setPaused(true);
    };
    q.addEventListener("change", on);
    return () => q.removeEventListener("change", on);
  }, []);

  const go = useCallback((n: number) => setI(Math.min(last, Math.max(0, n))), [last]);

  // Advance after SLIDE_MS on each slide; stops on the last slide and while paused.
  // Pausing keeps the time left on the slide, so the timer and the progress bar stay in step.
  const remaining = useRef(SLIDE_MS);
  const shown = useRef(i);
  useEffect(() => {
    if (shown.current !== i) {
      shown.current = i;
      remaining.current = SLIDE_MS;
    }
    if (paused || i >= last) return;
    const started = Date.now();
    const t = setTimeout(() => setI((n) => Math.min(last, n + 1)), remaining.current);
    return () => {
      clearTimeout(t);
      remaining.current = Math.max(0, remaining.current - (Date.now() - started));
    };
  }, [i, paused, last]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(i + 1);
      else if (e.key === "ArrowLeft") go(i - 1);
      else if (e.key === " ") {
        e.preventDefault();
        setPaused((p) => !p);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [i, go]);

  const s = slides[i];

  return (
    <div className="fixed inset-0 z-[100] flex flex-col bg-turf text-chalk" role="region" aria-label={`${year} year in review`}>
      <div className="flex gap-1 px-4 pt-4" aria-hidden>
        {slides.map((_, n) => (
          <div key={n} className="h-1 min-w-0 flex-1 overflow-hidden rounded-full bg-chalk/15">
            <div
              key={n === i ? `now-${i}` : `n-${n}`}
              className="h-full bg-bulb"
              style={{
                width: n < i || (n === i && reduced) ? "100%" : "0%",
                ...(n === i && !reduced ? { width: "100%", animation: `reel-fill ${SLIDE_MS}ms linear`, animationPlayState: paused ? "paused" : "running" } : {}),
              }}
            />
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between px-4 py-3 text-sm text-fog">
        <span className="num">
          {i + 1} / {slides.length}
        </span>
        <Link href={exitHref} className="rounded-full border border-chalk/20 px-4 py-1.5 hover:text-chalk">
          Close
        </Link>
      </div>

      <div className="flex min-h-0 flex-1 items-center justify-center overflow-y-auto px-6">
        <div key={i} className={`reel-slide mx-auto w-full max-w-3xl text-center ${reduced ? "" : "reel-in"}`} aria-live="polite">
          <p className="text-lg uppercase tracking-widest text-fog">{s.kicker}</p>
          <p className={`display mt-4 break-words text-6xl leading-tight sm:text-8xl ${TONE[s.tone]}`}>{s.big}</p>
          <p className="mx-auto mt-6 max-w-[34ch] text-xl text-chalk/90 sm:text-2xl">{s.text}</p>
        </div>
      </div>

      <div className="flex items-center justify-center gap-3 px-4 pb-6 pt-3">
        <button type="button" onClick={() => go(i - 1)} disabled={i === 0} className="rounded-full border border-chalk/20 px-5 py-2 text-sm disabled:opacity-30">
          Back
        </button>
        <button type="button" onClick={() => setPaused((p) => !p)} className="rounded-full border border-bulb px-5 py-2 text-sm font-semibold text-bulb">
          {paused ? "Play" : "Pause"}
        </button>
        <button type="button" onClick={() => go(i + 1)} disabled={i === last} className="rounded-full border border-chalk/20 px-5 py-2 text-sm disabled:opacity-30">
          Next
        </button>
      </div>
      <p className="px-4 pb-4 text-center text-xs text-fog">
        In plain English: the season in {slides.length} slides, every number taken from the real scores. A new slide every 5 seconds; arrow keys
        move, space pauses.
      </p>

      <style>{`
@keyframes reel-fill { from { width: 0%; } to { width: 100%; } }
@keyframes reel-in { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; } }
.reel-in { animation: reel-in 450ms ease-out; }
@media (prefers-reduced-motion: reduce) { .reel-in { animation: none; } }
`}</style>
    </div>
  );
}
