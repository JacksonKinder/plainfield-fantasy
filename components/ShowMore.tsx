"use client";

import { useState, type ReactNode } from "react";

/** Shows the first five rows of a table the server already drew, with a button for the rest. */
export function ShowMore({ total, children }: { total: number; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  if (total <= 5) return children;
  return (
    <div data-short={open ? undefined : ""} className="short">
      {children}
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="more">
        {open ? "Show 5" : `Show all ${total}`}
      </button>
    </div>
  );
}
