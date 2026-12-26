"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { calm, move } from "@/lib/feel";

/** A number whose digits roll up when it rises and down when it falls. `className` goes on every digit, so gradient text still works. */
export function Roll({ value, decimals = 0, plus = false, className = "" }: { value: number; decimals?: number; plus?: boolean; className?: string }) {
  const text = `${plus && value >= 0 ? "+" : ""}${value.toFixed(decimals)}`;
  const last = useRef({ value, text });
  const box = useRef<HTMLSpanElement>(null);
  const [from, setFrom] = useState<{ old: string; way: number } | null>(null);

  useLayoutEffect(() => {
    const was = last.current;
    last.current = { value, text };
    if (was.text === text || calm()) return;
    setFrom({ old: was.text.padStart(text.length, " ").slice(-text.length), way: value > was.value ? 1 : -1 });
  }, [value, text]);

  useLayoutEffect(() => {
    if (!from || !box.current) return;
    let live = true;
    const moves = [...box.current.querySelectorAll(".roll-digit")].flatMap(({ children: [fresh, stale] }) => [
      move(fresh, [{ transform: `translateY(${from.way * 100}%)` }, { transform: "none" }], 420),
      move(stale, [{ transform: "none" }, { transform: `translateY(${from.way * -100}%)` }], 420, { fill: "forwards" }),
    ]);
    Promise.all(moves).then(() => live && setFrom(null));
    return () => {
      live = false;
    };
  }, [from, text]);

  return (
    <span className="num roll">
      <span className={from ? "sr-only" : className}>{text}</span>
      {from && (
        <span ref={box} aria-hidden="true">
          {[...text].map((d, i) =>
            d === from.old[i] ? (
              <span key={i} className={className}>{d}</span>
            ) : (
              <span key={`${i}-${text}`} className="roll-digit">
                <span className={className}>{d}</span>
                <span className={className}>{from.old[i]}</span>
              </span>
            ),
          )}
        </span>
      )}
    </span>
  );
}
