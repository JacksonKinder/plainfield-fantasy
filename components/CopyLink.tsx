"use client";

import { useRef, useState } from "react";
import { notice } from "@/lib/feel";

/** Copies this page's address, choices included. The icon blurs into a checkmark. */
export function CopyLink({ label = "Copy link" }: { label?: string }) {
  const [done, setDone] = useState(false);
  const timer = useRef(0);
  return (
    <button
      type="button"
      className="btn"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(window.location.href);
          setDone(true);
          clearTimeout(timer.current);
          timer.current = window.setTimeout(() => setDone(false), 1800);
          notice("Link copied.");
        } catch {
          notice("The browser blocked copying. Copy the address from the address bar.", { ok: false });
        }
      }}
    >
      <SwapIcon on={done} a="M9 9h10v11H9zM5 15V4h10" b="M5 12.5l4.5 4.5L19 7.5" />
      {label}
    </button>
  );
}

export function SwapIcon({ on, a, b }: { on: boolean; a: string; b: string }) {
  return (
    <span className="swap" data-on={on ? "" : undefined} aria-hidden="true">
      <svg viewBox="0 0 24 24"><path d={a} /></svg>
      <svg viewBox="0 0 24 24"><path d={b} /></svg>
    </span>
  );
}
