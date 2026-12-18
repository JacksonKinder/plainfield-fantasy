"use client";

import { useEffect, useRef, useState } from "react";

// Pull down at the top of the page on a phone to refresh. A football rolls in while you pull and bobs while it loads.
export function PullToRefresh({ onRefresh, children }: { onRefresh: () => Promise<void>; children: React.ReactNode }) {
  const [pull, setPull] = useState(0);
  const [busy, setBusy] = useState(false);
  const pullRef = useRef(0);
  const start = useRef<number | null>(null);
  const refresh = useRef(onRefresh);
  refresh.current = onRefresh;

  useEffect(() => {
    const set = (v: number) => {
      pullRef.current = v;
      setPull(v);
    };
    const down = (e: TouchEvent) => {
      start.current = window.scrollY <= 0 && e.touches.length === 1 ? e.touches[0].clientY : null;
    };
    const move = (e: TouchEvent) => {
      if (start.current == null) return;
      const dy = e.touches[0].clientY - start.current;
      set(dy > 0 ? Math.min(90, dy * 0.5) : 0);
    };
    const end = async () => {
      if (start.current == null) return;
      start.current = null;
      if (pullRef.current >= 60) {
        setBusy(true);
        set(56);
        try {
          await refresh.current();
        } finally {
          setBusy(false);
          set(0);
        }
      } else set(0);
    };
    window.addEventListener("touchstart", down, { passive: true });
    window.addEventListener("touchmove", move, { passive: true });
    window.addEventListener("touchend", end, { passive: true });
    return () => {
      window.removeEventListener("touchstart", down);
      window.removeEventListener("touchmove", move);
      window.removeEventListener("touchend", end);
    };
  }, []);

  return (
    <>
      <div aria-hidden="true" className="grid place-items-end justify-center overflow-hidden transition-[height] duration-200 motion-reduce:transition-none" style={{ height: pull, transitionDuration: pull && !busy ? "0ms" : undefined }}>
        <svg viewBox="0 0 120 72" className={`mb-1 h-8 w-12 ${busy ? "snap-ball" : ""}`} style={{ transform: busy ? undefined : `rotate(${pull * 4}deg)`, opacity: Math.min(1, pull / 50) }}>
          <path d="M3 36C21 3 99 3 117 36C99 69 21 69 3 36Z" fill="#8a4318" stroke="#2a1205" strokeWidth="2" />
          <path d="M19 17C13 28 13 44 19 55M101 17C107 28 107 44 101 55M30 36H90M42 29V43M51 28.5V43.5M60 28V44M69 28.5V43.5M78 29V43" fill="none" stroke="#f4efe6" strokeWidth="3" strokeLinecap="round" />
        </svg>
      </div>
      <span role="status" className="sr-only">{busy ? "Refreshing scores" : ""}</span>
      {children}
    </>
  );
}
