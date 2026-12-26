"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/** On a phone, cards sit in a row you swipe through: the middle one is full size and its neighbors sit back. On wider screens it is a normal grid. */
export function Reel({ total, className = "", children }: { total: number; className?: string; children: ReactNode }) {
  const box = useRef<HTMLUListElement>(null);
  const [at, setAt] = useState(0);
  useEffect(() => {
    const el = box.current!;
    let frame = 0;
    const read = () => {
      frame = 0;
      const mid = el.scrollLeft + el.clientWidth / 2;
      let best = 0, gap = Infinity;
      [...el.children].forEach((c, i) => {
        const d = Math.abs((c as HTMLElement).offsetLeft + (c as HTMLElement).offsetWidth / 2 - mid);
        if (d < gap) [best, gap] = [i, d];
      });
      [...el.children].forEach((c, i) => c.classList.toggle("mid", i === best));
      setAt(best);
    };
    const later = () => (frame ||= requestAnimationFrame(read));
    read();
    el.addEventListener("scroll", later, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener("scroll", later);
    };
  }, []);
  return (
    <>
      <ul ref={box} data-no-swipe className={`reel relative ${className}`}>
        {children}
      </ul>
      <p className="num mt-3 text-center text-sm text-fog sm:hidden">
        {at + 1} of {total}
      </p>
    </>
  );
}
