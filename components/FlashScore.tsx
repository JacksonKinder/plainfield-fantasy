"use client";

import { useEffect, useRef, useState } from "react";
import { scoreUp } from "@/lib/stadium-sound";
import { Roll } from "./Roll";

// A live score whose digits roll and that glows briefly whenever it changes between refreshes.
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
  return (
    <span className={flash ? "score-flash" : undefined}>
      <Roll value={value} decimals={2} className="bulbs" />
    </span>
  );
}
