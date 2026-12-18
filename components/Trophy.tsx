import { useId } from "react";

// A small gold cup with a light glint that sweeps across it every few seconds (CSS; see globals.css). Decorative.
export function Trophy({ className = "" }: { className?: string }) {
  const id = useId();
  const gold = `${id}-gold`;
  const clip = `${id}-clip`;
  const cup = "M18 8H46V22C46 33 40 40 32 41C24 40 18 33 18 22Z";
  return (
    <svg viewBox="0 0 64 64" className={`trophy ${className}`} aria-hidden="true">
      <defs>
        <linearGradient id={gold} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffe9a8" />
          <stop offset="0.5" stopColor="#f3b63a" />
          <stop offset="1" stopColor="#a96a0c" />
        </linearGradient>
        <clipPath id={clip}>
          <path d={`${cup}M29 41H35V50H29ZM22 50H42V56H22Z`} />
        </clipPath>
      </defs>
      <path d="M18 12H10C10 22 14 26 20 27M46 12H54C54 22 50 26 44 27" fill="none" stroke={`url(#${gold})`} strokeWidth="3" strokeLinecap="round" />
      <path d={`${cup}M29 41H35V50H29ZM22 50H42V56H22Z`} fill={`url(#${gold})`} />
      <g clipPath={`url(#${clip})`}>
        <rect className="trophy-glint" x="-24" y="0" width="10" height="64" fill="#fff" opacity="0.75" transform="skewX(-20)" />
      </g>
    </svg>
  );
}
