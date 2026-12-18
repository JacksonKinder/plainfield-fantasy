"use client";

import { useEffect, useRef, useState } from "react";
import { scoreUp } from "@/lib/stadium-sound";

// A live score that pops and glows briefly whenever it changes between refreshes.
export function FlashScore({ value }: { value: number }) {
  const prev = useRef(value);
  const [flash, setFlash] = useState(false);
  useEffect(() => {
    if (prev.current === value) return;
    scoreUp(value - prev.current);
    prev.current = value;
    setFlash(true);
    const t = setTimeout(() => setFlash(false), 1400);
    return () => clearTimeout(t);
  }, [value]);
  return <span className={`num bulbs${flash ? " score-flash" : ""}`}>{value.toFixed(2)}</span>;
}
