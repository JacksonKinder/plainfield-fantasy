"use client";

import { useEffect, useState } from "react";

// The tunnel entrance: stadium lights snap on one after another, smoke rolls past, then the wordmark and the reigning champion
// come out. Plays once per browser session, never under "reduce motion", and can be skipped with the button or Escape.
export function SeasonIntro({ team, manager, year }: { team: string; manager: string; year: number }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (sessionStorage.getItem("pf-intro")) return;
    sessionStorage.setItem("pf-intro", "1");
    setShow(true);
    const t = setTimeout(() => setShow(false), 4200);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setShow(false);
    window.addEventListener("keydown", esc);
    return () => {
      clearTimeout(t);
      window.removeEventListener("keydown", esc);
    };
  }, []);
  if (!show) return null;
  return (
    <div role="dialog" aria-label="Welcome" className="intro tunnel-intro fixed inset-0 z-[60] grid place-items-center overflow-hidden bg-turf text-center">
      <div className="tunnel" aria-hidden="true">
        <span className="tl" style={{ "--l": "-6%", "--d": "0.15s" } as React.CSSProperties} />
        <span className="tl" style={{ "--l": "32%", "--d": "0.55s" } as React.CSSProperties} />
        <span className="tl" style={{ "--l": "70%", "--d": "0.95s" } as React.CSSProperties} />
        <span className="smoke" style={{ "--x": "10%", "--d": "0.4s" } as React.CSSProperties} />
        <span className="smoke" style={{ "--x": "45%", "--d": "1s" } as React.CSSProperties} />
        <span className="smoke" style={{ "--x": "78%", "--d": "0.7s" } as React.CSSProperties} />
      </div>
      <div className="relative">
        <p className="intro-line display text-5xl sm:text-7xl" style={{ animationDelay: "1.1s" }}><span className="wordmark">Plainfield Fantasy</span></p>
        <p className="intro-line display mt-6 text-4xl text-bulb sm:text-6xl" style={{ animationDelay: "1.8s" }}>{team}</p>
        <p className="intro-line mt-3 text-2xl" style={{ animationDelay: "2.3s" }}>{manager}, {year} champion</p>
        <button type="button" onClick={() => setShow(false)} className="mt-10 rounded-full border border-chalk/30 px-4 py-1.5 text-sm text-fog hover:text-chalk">
          Skip
        </button>
      </div>
    </div>
  );
}
