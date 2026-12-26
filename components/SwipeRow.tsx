"use client";

import { useRef, type ReactNode } from "react";
import { vanish } from "@/lib/feel";

/** A list row. On a phone, swipe it left to reveal the action; with a mouse the action is always there. */
export function SwipeRow({ children, action, label, onAction }: { children: ReactNode; action: string; label: string; onAction: () => void }) {
  const row = useRef<HTMLLIElement>(null);
  const going = useRef(false);
  return (
    <li ref={row} className="swipe" data-no-swipe>
      <div className="swipe-front">{children}</div>
      <button type="button" aria-label={label} className="swipe-act" onClick={async () => {
        if (going.current) return;
        going.current = true;
        await vanish(row.current);
        onAction();
      }}>
        {action}
      </button>
    </li>
  );
}
