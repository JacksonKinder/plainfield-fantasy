"use client";
import { useState, type ReactNode } from "react";

export function IdentityFlip({ front, back }: { front: ReactNode; back: ReactNode }) {
  const [flipped, setFlipped] = useState(false);
  return (
    <button
      type="button"
      onClick={() => setFlipped((f) => !f)}
      aria-pressed={flipped}
      aria-label="Flip card"
      className="block aspect-[5/7] w-full max-w-sm text-left [perspective:1200px]"
    >
      <span className={`relative block h-full w-full transition-transform duration-500 [transform-style:preserve-3d] ${flipped ? "[transform:rotateY(180deg)]" : ""}`}>
        <span className="absolute inset-0 block [backface-visibility:hidden]">{front}</span>
        <span className="absolute inset-0 block [backface-visibility:hidden] [transform:rotateY(180deg)]">{back}</span>
      </span>
    </button>
  );
}
