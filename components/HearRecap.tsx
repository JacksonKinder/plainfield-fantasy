"use client";

import { useEffect, useRef, useState } from "react";

// "Hear the recap": the browser's built-in voice reads the text aloud. Nothing is sent anywhere and it only starts when clicked.
// Long text is read a sentence or two at a time, because some browsers cut off a single long reading.
const chunks = (text: string) => text.match(/[^.!?]+[.!?]+["')\]]*\s*|[^.!?]+$/g)?.map((s) => s.trim()).filter(Boolean) ?? [];

export function HearRecap({ text, label = "Hear the recap" }: { text: string; label?: string }) {
  const [ok, setOk] = useState(false);
  const [on, setOn] = useState(false);
  const run = useRef(0);

  useEffect(() => {
    setOk("speechSynthesis" in window);
    return () => window.speechSynthesis?.cancel();
  }, []);

  if (!ok) return null;

  const stop = () => {
    run.current++;
    window.speechSynthesis.cancel();
    setOn(false);
  };

  const start = () => {
    const synth = window.speechSynthesis;
    synth.cancel();
    const id = ++run.current;
    const voices = synth.getVoices();
    const voice = voices.find((v) => v.lang === "en-US" && /male|daniel|alex|fred|google us/i.test(v.name)) ?? voices.find((v) => v.lang.startsWith("en"));
    const parts = chunks(text);
    parts.forEach((part, i) => {
      const u = new SpeechSynthesisUtterance(part);
      if (voice) u.voice = voice;
      u.rate = 1.04;
      u.pitch = 0.95;
      if (i === parts.length - 1) u.onend = () => run.current === id && setOn(false);
      u.onerror = () => run.current === id && setOn(false);
      synth.speak(u);
    });
    setOn(true);
  };

  return (
    <button
      type="button"
      onClick={on ? stop : start}
      aria-pressed={on}
      className="inline-flex items-center gap-2 rounded-full border border-bulb/50 px-3 py-1 text-sm font-semibold text-bulb hover:bg-bulb hover:text-turf pointer-coarse:min-h-11"
    >
      <span aria-hidden="true">{on ? "■" : "▶"}</span> {on ? "Stop" : label}
    </button>
  );
}
