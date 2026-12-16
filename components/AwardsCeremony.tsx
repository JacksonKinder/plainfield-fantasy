"use client";

import { useCallback, useEffect, useState } from "react";
import { Confetti } from "@/components/Confetti";

type Winner = { id: string; name: string; color: string; avatar: string | null };
type Item = { title: string; group: string; winners: Winner[]; text: string };

export function AwardsCeremony({ items, year }: { items: Item[]; year: number }) {
  const [i, setI] = useState(0);
  const [open, setOpen] = useState(false);
  const last = items.length - 1;

  const next = useCallback(() => {
    if (!open) return setOpen(true);
    if (i < last) {
      setI(i + 1);
      setOpen(false);
    }
  }, [open, i, last]);
  const back = useCallback(() => {
    if (open) return setOpen(false);
    if (i > 0) {
      setI(i - 1);
      setOpen(true);
    }
  }, [open, i]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Leave typing, shortcuts, links and open dialogs (like site search) alone.
      if (e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return;
      const el = e.target as HTMLElement | null;
      if (el && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT", "A"].includes(el.tagName))) return;
      if (document.querySelector('[role="dialog"]')) return;
      if (e.key === "ArrowRight" || e.key === "ArrowDown" || e.key === " " || e.key === "Enter") {
        if (el?.tagName === "BUTTON" && e.key !== "ArrowRight" && e.key !== "ArrowDown") return;
        e.preventDefault();
        next();
      } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        e.preventDefault();
        back();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, back]);

  if (!items.length) return <p className="mt-8 text-fog">No awards to hand out yet.</p>;
  const it = items[i];

  return (
    <div className="mt-6 grid min-h-[70vh] grid-cols-1 place-items-center rounded-xl border border-chalk/10 bg-pitch px-4 py-10 text-center">
      {open && <Confetti key={`${i}-${open}`} />}
      <div className="w-full min-w-0 max-w-4xl" aria-live="polite">
        <p className="num text-lg text-fog">
          {year} · {it.group} · {i + 1} of {items.length}
        </p>
        <h2 className="display mt-3 break-words text-5xl text-bulb sm:text-7xl">{it.title}</h2>

        <div className="relative mx-auto mt-10 min-h-[18rem] w-full max-w-2xl">
          <div
            className={`absolute inset-0 grid place-items-center rounded-lg border-2 border-bulb/60 bg-turf motion-safe:transition-all motion-safe:duration-500 ${
              open ? "pointer-events-none translate-y-6 scale-95 opacity-0" : "opacity-100"
            }`}
            aria-hidden={open}
          >
            <span className="display text-6xl text-bulb sm:text-8xl" aria-hidden>
              &#9993;
            </span>
          </div>
          <div
            className={`flex min-h-[18rem] flex-col items-center justify-center gap-4 motion-safe:transition-all motion-safe:duration-500 ${
              open ? "opacity-100" : "pointer-events-none translate-y-6 opacity-0"
            }`}
            aria-hidden={!open}
          >
            <p className="text-lg text-fog">And the winner is</p>
            <div className="flex flex-wrap items-center justify-center gap-6">
              {it.winners.map((w) => (
                <div key={w.id} className="flex min-w-0 flex-col items-center gap-3">
                  {w.avatar ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={w.avatar} alt="" width={96} height={96} className="h-24 w-24 rounded-full object-cover" style={{ boxShadow: `0 0 0 4px ${w.color}` }} />
                  ) : (
                    <span className="grid h-24 w-24 place-items-center rounded-full text-3xl font-bold text-turf" style={{ background: w.color }}>
                      {w.name.slice(0, 2).toUpperCase()}
                    </span>
                  )}
                  <span className="display break-words text-5xl sm:text-7xl" style={{ color: w.color }}>
                    {w.name}
                  </span>
                </div>
              ))}
            </div>
            <p className="num break-words text-2xl text-chalk sm:text-3xl">{it.text}</p>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <button type="button" onClick={back} disabled={i === 0 && !open} className="rounded-full border border-chalk/30 px-5 py-2 text-fog hover:text-chalk disabled:opacity-30">
            Back
          </button>
          <button type="button" onClick={next} disabled={open && i === last} className="rounded-full bg-bulb px-8 py-3 text-lg font-semibold text-turf hover:opacity-90 disabled:opacity-40">
            {!open ? "Open the envelope" : i < last ? "Next award" : "That is a wrap"}
          </button>
        </div>
        <p className="mt-4 text-sm text-fog">Arrow keys, space or enter also work.</p>
      </div>
    </div>
  );
}
