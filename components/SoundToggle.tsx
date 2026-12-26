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
      className="btn"
    >
      <span aria-hidden="true">{on ? "🔊" : "🔈"}</span> Stadium sound {on ? "on" : "off"}
    </button>
  );
}
