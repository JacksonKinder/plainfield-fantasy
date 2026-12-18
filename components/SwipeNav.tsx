"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

// Swipe left or right on a phone to move to the next or previous page in a set (season pickers first, then hub tabs).
// It ignores swipes that start on a table, chart, slider or anything that scrolls sideways, so those still work normally.
type Entry = { priority: number; prev: string | null; next: string | null };
const entries = new Set<Entry>();
let push: (href: string) => void = () => {};
let installed = false;

function install() {
  if (installed) return;
  installed = true;
  let sx = 0, sy = 0, t = 0, ok = false;
  window.addEventListener(
    "touchstart",
    (e) => {
      const el = e.target as Element | null;
      ok = e.touches.length === 1 && !!el && !el.closest("input,textarea,select,table,svg,[role=dialog],.overflow-x-auto,[data-no-swipe]");
      sx = e.touches[0].clientX;
      sy = e.touches[0].clientY;
      t = Date.now();
    },
    { passive: true },
  );
  window.addEventListener(
    "touchend",
    (e) => {
      if (!ok) return;
      const dx = e.changedTouches[0].clientX - sx;
      const dy = e.changedTouches[0].clientY - sy;
      if (Math.abs(dx) < 80 || Math.abs(dy) > Math.abs(dx) * 0.6 || Date.now() - t > 600) return;
      const best = [...entries].sort((a, b) => b.priority - a.priority)[0];
      const href = dx < 0 ? best?.next : best?.prev;
      if (href) push(href);
    },
    { passive: true },
  );
}

export function SwipeNav({ prev, next, priority = 1 }: { prev: string | null; next: string | null; priority?: number }) {
  const router = useRouter();
  useEffect(() => {
    const entry = { priority, prev, next };
    entries.add(entry);
    push = (h) => router.push(h);
    install();
    return () => {
      entries.delete(entry);
    };
  }, [priority, prev, next, router]);
  return null;
}
