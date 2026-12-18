/** Shapes and motion for the stadium page. Motion only runs when the visitor has not asked for less of it. */
export function StadiumStyles() {
  const css = `
.st-banner { clip-path: polygon(0 0, 100% 0, 100% 100%, 50% 91%, 0 100%); }
.st-pennant { clip-path: polygon(0 0, 100% 50%, 0 100%); }
.st-jersey { clip-path: polygon(27% 0, 40% 7%, 60% 7%, 73% 0, 100% 16%, 90% 38%, 80% 33%, 80% 100%, 20% 100%, 20% 33%, 10% 38%, 0 16%); }
.st-vents { background: repeating-linear-gradient(180deg, rgb(0 0 0 / 0.55) 0 3px, rgb(246 248 255 / 0.08) 3px 4px, transparent 4px 8px); }
.st-truss {
  background:
    repeating-linear-gradient(60deg, rgb(246 248 255 / 0.035) 0 1px, transparent 1px 34px),
    repeating-linear-gradient(-60deg, rgb(246 248 255 / 0.035) 0 1px, transparent 1px 34px),
    linear-gradient(180deg, rgb(0 0 0 / 0.55), rgb(0 0 0 / 0.1) 70%, transparent);
}
.st-screen {
  background:
    radial-gradient(circle at center, rgb(255 132 51 / 0.06) 0 1px, transparent 1.5px) 0 0 / 6px 6px,
    radial-gradient(ellipse at 50% 0%, rgb(255 132 51 / 0.1), transparent 60%),
    var(--color-turf);
}
@keyframes st-sway { 0%, 100% { transform: rotate(-0.7deg); } 50% { transform: rotate(0.7deg); } }
@keyframes st-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.35; } }
@media (prefers-reduced-motion: no-preference) {
  .st-sway { transform-origin: 50% 0; animation: st-sway 8s ease-in-out infinite; animation-delay: calc(var(--i, 0) * -1.7s); }
  .st-pulse { animation: st-pulse 2.4s ease-in-out infinite; }
}
@media print { .st-sway, .st-pulse { animation: none !important; } }
`;
  return <style>{css}</style>;
}
