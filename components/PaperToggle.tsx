"use client";

import { useEffect, useRef, useState } from "react";
import { calm } from "@/lib/feel";
import { SwapIcon } from "./CopyLink";

// Newspaper mode: cream paper, serif type and ink-black text across the whole site. The choice is remembered, and an inline
// script in the layout applies it before the page paints so there is no flash. Colors come from the theme variables (globals.css).
export function PaperToggle() {
  const [on, setOn] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  useEffect(() => setOn(document.documentElement.dataset.paper === "1"), []);

  const flip = () => {
    const root = document.documentElement;
    const next = !on;
    const apply = () => {
      if (next) root.dataset.paper = "1";
      else delete root.dataset.paper;
    };
    setOn(next);
    try {
      localStorage.setItem("pf-paper", next ? "1" : "0");
    } catch {}
    if (calm() || !document.startViewTransition || !btn.current) return apply();
    // The new look spreads out from the button.
    const r = btn.current.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    root.dataset.wiping = "";
    const go = document.startViewTransition(apply);
    go.ready
      .then(() => root.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] }, { duration: 480, easing: "ease-in-out", pseudoElement: "::view-transition-new(root)" }))
      .catch(() => {});
    go.finished.catch(() => {}).then(() => delete root.dataset.wiping);
  };

  return (
    <button ref={btn} type="button" aria-pressed={on} aria-label="Newspaper mode" data-tip={on ? "Turn off newspaper mode" : "Newspaper mode"} onClick={flip} className="bar-btn">
      <SwapIcon on={on} a="M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M7.5 8.5h6M7.5 12h6M7.5 15.5h4" b="M12 3.5a8.5 8.5 0 1 0 8.5 8.5A6.5 6.5 0 0 1 12 3.5z" />
    </button>
  );
}
