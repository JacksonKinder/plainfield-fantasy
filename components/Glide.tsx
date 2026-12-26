"use client";

import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef, type HTMLAttributes, type RefObject } from "react";
import { calm, EASE } from "@/lib/feel";

type Spot = { x: number; y: number; w: number; h: number };
// Remembered by name, so the highlight can slide even when the tabs themselves were redrawn by a page change.
const spots = new Map<string, Spot>();

/** Slides the chosen tab's highlight (its ::before) from the tab that was chosen last. */
export function useGlide(name: string, box: RefObject<HTMLElement | null>, chosen: unknown) {
  useLayoutEffect(() => {
    const on = box.current?.querySelector<HTMLElement>('[aria-current="page"], [aria-pressed="true"], [aria-selected="true"]');
    if (!on) return void spots.delete(name);
    const to = { x: on.offsetLeft, y: on.offsetTop, w: on.offsetWidth, h: on.offsetHeight };
    const from = spots.get(name);
    spots.set(name, to);
    if (!from || calm() || from.y !== to.y || !to.w || (from.x === to.x && from.w === to.w)) return;
    on.animate([{ left: `${from.x - to.x}px`, width: `${from.w}px` }, { left: "0px", width: `${to.w}px` }], { duration: 320, easing: EASE, pseudoElement: "::before" });
  }, [name, chosen, box]);
}

/** A row of links whose current-page highlight slides when you change page. */
export function GlideNav({ name, children, ...rest }: { name: string } & HTMLAttributes<HTMLElement>) {
  const ref = useRef<HTMLElement>(null);
  useGlide(name, ref, usePathname());
  return (
    <nav ref={ref} {...rest}>
      {children}
    </nav>
  );
}

/** One choice out of a few. The chosen one is white; orange is kept for the button that does something. */
export function Pills<T extends string>({ name, label, value, options, onChange }: { name: string; label: string; value: T; options: readonly (readonly [T, string])[]; onChange: (v: T) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useGlide(name, ref, value);
  return (
    <div ref={ref} role="group" aria-label={label} className="picks">
      {options.map(([v, text]) => (
        <button key={v} type="button" aria-pressed={v === value} onClick={() => onChange(v)} className="pick">
          {text}
        </button>
      ))}
    </div>
  );
}
