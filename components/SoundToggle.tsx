"use client";

import { useEffect, useState } from "react";
import { setSound, soundOn, wakeSound } from "@/lib/stadium-sound";

export function SoundToggle() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    setOn(soundOn());
    const wake = () => wakeSound();
    window.addEventListener("pointerdown", wake, { once: true });
    return () => window.removeEventListener("pointerdown", wake);
  }, []);
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => {
        setSound(!on);
        setOn(!on);
      }}
      className="inline-flex items-center gap-2 rounded-full border border-chalk/25 px-3 py-1 text-sm text-fog hover:text-chalk aria-pressed:border-bulb aria-pressed:bg-bulb/15 aria-pressed:text-chalk pointer-coarse:min-h-11"
    >
      <span aria-hidden="true">{on ? "🔊" : "🔈"}</span> Stadium sound {on ? "on" : "off"}
    </button>
  );
}
