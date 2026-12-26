"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { calm, EASE } from "@/lib/feel";

type Seat = { id: string; label: string; body: ReactNode };

/** The draft order. Drag a manager onto another seat and the two swap (on a phone, press and hold first). Arrow keys do the same one seat at a time. */
export function Seats({ seats, onSwap }: { seats: Seat[]; onSwap: (from: number, to: number) => void }) {
  const list = useRef<HTMLOListElement>(null);
  const drag = useRef<{ i: number; x: number; y: number; el: HTMLElement; ghost: HTMLElement | null; to: number; timer: number } | null>(null);
  const spots = useRef(new Map<string, DOMRect>());
  const focus = useRef<string | null>(null);
  const [said, setSaid] = useState("");

  // After a swap, both seats slide to their new places.
  useLayoutEffect(() => {
    for (const el of list.current?.querySelectorAll<HTMLElement>("[data-seat]") ?? []) {
      const id = el.dataset.id!, now = el.getBoundingClientRect(), was = spots.current.get(id);
      if (was && !calm() && (was.left !== now.left || was.top !== now.top)) el.animate([{ transform: `translate(${was.left - now.left}px, ${was.top - now.top}px)` }, { transform: "none" }], { duration: 260, easing: EASE });
      if (focus.current === id) {
        el.focus();
        focus.current = null;
      }
    }
    spots.current.clear();
  }, [seats]);

  const swap = (from: number, to: number) => {
    if (to < 0 || to >= seats.length || to === from) return;
    for (const el of list.current!.querySelectorAll<HTMLElement>("[data-seat]")) spots.current.set(el.dataset.id!, el.getBoundingClientRect());
    setSaid(`${seats[from].label} moved to pick ${to + 1}.`);
    onSwap(from, to);
  };

  const lift = () => {
    const d = drag.current;
    if (!d || d.ghost) return;
    const r = d.el.getBoundingClientRect();
    const ghost = d.el.cloneNode(true) as HTMLElement;
    ghost.classList.add("seat-ghost");
    Object.assign(ghost.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
    document.body.append(ghost);
    requestAnimationFrame(() => ghost.classList.add("up"));
    d.ghost = ghost;
    d.el.classList.add("taken");
  };
  const end = (drop: boolean) => {
    const d = drag.current;
    if (!d) return;
    clearTimeout(d.timer);
    d.ghost?.remove();
    d.el.classList.remove("taken");
    list.current?.querySelector(".over")?.classList.remove("over");
    drag.current = null;
    if (drop && d.ghost && d.to >= 0) swap(d.i, d.to);
  };

  useEffect(() => {
    const el = list.current!;
    // Once a seat is lifted, the finger moves the seat and not the page.
    const hold = (e: TouchEvent) => drag.current?.ghost && e.preventDefault();
    const esc = (e: KeyboardEvent) => e.key === "Escape" && end(false);
    el.addEventListener("touchmove", hold, { passive: false });
    document.addEventListener("keydown", esc);
    return () => {
      end(false);
      el.removeEventListener("touchmove", hold);
      document.removeEventListener("keydown", esc);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <ol ref={list} data-no-swipe className="flex flex-wrap gap-2 text-sm">
        {seats.map((s, i) => (
          <li key={s.id}>
            <button
              type="button"
              data-seat={i}
              data-id={s.id}
              aria-label={`Pick ${i + 1}: ${s.label}. Use the arrow keys to move.`}
              className="seat rounded-full border border-chalk/15 px-3 py-1 pointer-coarse:min-h-11"
              onContextMenu={(e) => e.preventDefault()}
              onPointerDown={(e) => {
                if (e.button !== 0) return;
                end(false);
                const d = { i, x: e.clientX, y: e.clientY, el: e.currentTarget, ghost: null, to: -1, timer: 0 };
                drag.current = d;
                if (e.pointerType === "mouse") e.currentTarget.setPointerCapture(e.pointerId);
                else d.timer = window.setTimeout(lift, 220);
              }}
              onPointerMove={(e) => {
                const d = drag.current;
                if (!d) return;
                const dx = e.clientX - d.x, dy = e.clientY - d.y;
                if (!d.ghost) {
                  if (Math.hypot(dx, dy) < 6) return;
                  if (e.pointerType !== "mouse") return end(false); // moved before the hold was up: that is a scroll
                  lift();
                }
                d.ghost!.style.transform = `translate(${dx}px, ${dy}px)`;
                const over = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-seat]:not(.seat-ghost)");
                list.current!.querySelector(".over")?.classList.remove("over");
                d.to = over && over !== d.el ? Number(over.dataset.seat) : -1;
                if (d.to >= 0) over!.classList.add("over");
              }}
              onPointerUp={() => end(true)}
              onPointerCancel={() => end(false)}
              onKeyDown={(e) => {
                const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
                if (!step) return;
                e.preventDefault();
                focus.current = s.id;
                swap(i, i + step);
              }}
            >
              {s.body}
            </button>
          </li>
        ))}
      </ol>
      <p aria-live="polite" className="sr-only">{said}</p>
    </>
  );
}
