"use client";

import { useEffect, useState } from "react";

export function SeasonIntro({ team, manager, year }: { team: string; manager: string; year: number }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (sessionStorage.getItem("pf-intro")) return;
    sessionStorage.setItem("pf-intro", "1");
    setShow(true);
    const t = setTimeout(() => setShow(false), 3600);
    return () => clearTimeout(t);
  }, []);
  if (!show) return null;
  return (
    <div role="dialog" aria-label="Welcome" className="intro fixed inset-0 z-[60] grid place-items-center bg-turf text-center">
      <div>
        <p className="intro-line text-xl text-fog" style={{ animationDelay: "0.1s" }}>Plainfield Fantasy</p>
        <p className="intro-line display mt-2 text-6xl text-bulb sm:text-8xl" style={{ animationDelay: "0.6s" }}>{team}</p>
        <p className="intro-line mt-3 text-2xl" style={{ animationDelay: "1.2s" }}>{manager}, {year} champion</p>
        <button type="button" onClick={() => setShow(false)} className="mt-10 rounded-full border border-chalk/30 px-4 py-1.5 text-sm text-fog hover:text-chalk">
          Skip
        </button>
      </div>
    </div>
  );
}
