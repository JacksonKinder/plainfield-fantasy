"use client";

import { useEffect, useState } from "react";

// Newspaper mode: cream paper, serif type and ink-black text across the whole site. The choice is remembered, and an inline
// script in the layout applies it before the page paints so there is no flash. Colors come from the theme variables (globals.css).
export function PaperToggle() {
  const [on, setOn] = useState(false);
  useEffect(() => setOn(document.documentElement.dataset.paper === "1"), []);
  return (
    <button
      type="button"
      aria-pressed={on}
      title="Newspaper mode"
      onClick={() => {
        const next = !on;
        setOn(next);
        if (next) document.documentElement.dataset.paper = "1";
        else delete document.documentElement.dataset.paper;
        try {
          localStorage.setItem("pf-paper", next ? "1" : "0");
        } catch {}
      }}
      className="pointer-coarse:min-h-11 pointer-coarse:inline-flex pointer-coarse:items-center whitespace-nowrap rounded-full border border-chalk/25 px-3 py-1 text-sm text-fog hover:text-chalk aria-pressed:bg-chalk/15 aria-pressed:text-chalk"
    >
      Paper
    </button>
  );
}
