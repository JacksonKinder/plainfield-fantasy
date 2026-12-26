"use client";

import { useEffect, useRef, useState } from "react";

const HOLD = 2000;

/** Has to be held for two seconds, so nothing is lost to a stray tap. Letting go early drains it. A screen reader's press asks for a second press. */
export function HoldButton({ children, onHold, disabled, className = "" }: { children: string; onHold: () => void; disabled?: boolean; className?: string }) {
  const [on, setOn] = useState(false);
  const [hint, setHint] = useState<string | null>(null);
  const timer = useRef(0);
  const hintTimer = useRef(0);
  const began = useRef(0);
  const armed = useRef(false);
  const fire = useRef(onHold);
  fire.current = onHold;
  useEffect(() => () => (clearTimeout(timer.current), clearTimeout(hintTimer.current)), []);

  const say = (text: string) => {
    setHint(text);
    clearTimeout(hintTimer.current);
    hintTimer.current = window.setTimeout(() => {
      setHint(null);
      armed.current = false;
    }, 3000);
  };
  const start = () => {
    if (disabled || on) return;
    setOn(true);
    began.current = performance.now();
    timer.current = window.setTimeout(() => {
      setOn(false);
      began.current = -1; // done: the release that follows is not an early one
      fire.current();
    }, HOLD);
  };
  const stop = () => {
    clearTimeout(timer.current);
    if (on && began.current > 0) say("Keep holding");
    setOn(false);
  };
  return (
    <button
      type="button"
      disabled={disabled}
      className={`hold ${on ? "holding" : ""} ${className}`}
      onPointerDown={(e) => e.button === 0 && start()}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if (e.key !== " " && e.key !== "Enter") return;
        e.preventDefault();
        if (!e.repeat) start();
      }}
      onKeyUp={(e) => (e.key === " " || e.key === "Enter") && (e.preventDefault(), stop())}
      onBlur={stop}
      onClick={(e) => {
        if (e.detail !== 0) return;
        if (armed.current) {
          armed.current = false;
          setHint(null);
          fire.current();
        } else {
          say("Press again to confirm");
          armed.current = true;
        }
      }}
    >
      <span aria-live="polite">{hint ?? children}</span>
    </button>
  );
}
