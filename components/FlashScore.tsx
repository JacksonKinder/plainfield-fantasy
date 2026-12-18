"use client";

import { useEffect, useRef, useState } from "react";

// A live score that pops and glows briefly whenever it changes between refreshes.
export function FlashScore({ value }: { value: number }) {
  const prev = useRef(value);
  const [flash, setFlash] = useState(false);
  useEffect(() => {
    if (prev.current === value) return;
    prev.current = value;
    setFlash(true);
    const t = setTimeout(() => setFlash(false), 1400);
    return () => clearTimeout(t);
  }, [value]);
  return <span className={`num bulbs${flash ? " score-flash" : ""}`}>{value.toFixed(2)}</span>;
}
