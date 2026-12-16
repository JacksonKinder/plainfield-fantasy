"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

export function TvDeck({ slides, titles }: { slides: ReactNode[]; titles: string[] }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (paused) return;
    const id = setInterval(() => setI((v) => (v + 1) % slides.length), 15000);
    return () => clearInterval(id);
  }, [paused, slides.length]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") setI((v) => (v + 1) % slides.length);
      if (e.key === "ArrowLeft") setI((v) => (v - 1 + slides.length) % slides.length);
      if (e.key === " ") setPaused((p) => !p);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [slides.length]);
  return (
    <div ref={box} className="bg-turf py-6">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <h2 className="display text-4xl text-bulb">{titles[i]}</h2>
        <span className="num text-fog">
          {i + 1} / {slides.length}
        </span>
        <div className="ml-auto flex gap-2">
          <button type="button" onClick={() => setI((v) => (v - 1 + slides.length) % slides.length)} className="rounded-full border border-chalk/30 px-3 py-1 text-sm">Back</button>
          <button type="button" onClick={() => setPaused((p) => !p)} className="rounded-full border border-chalk/30 px-3 py-1 text-sm">{paused ? "Resume" : "Pause"}</button>
          <button type="button" onClick={() => setI((v) => (v + 1) % slides.length)} className="rounded-full border border-chalk/30 px-3 py-1 text-sm">Next</button>
          <button type="button" onClick={() => box.current?.requestFullscreen?.()} className="rounded-full bg-bulb px-4 py-1 text-sm font-bold text-turf">Full screen</button>
        </div>
      </div>
      <div className="min-h-[60vh]">{slides[i]}</div>
    </div>
  );
}
