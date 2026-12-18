// Decorative background: rising embers and drifting glass bubbles. Purely visual, so it is hidden from screen readers and
// pointers, sits behind the page, and every animation stops under "reduce motion" (see globals.css). Positions are fixed
// numbers so the server and the browser always draw the same thing.
const EMBERS = Array.from({ length: 18 }, (_, i) => ({
  x: `${(i * 37 + 7) % 100}%`,
  s: `${4 + ((i * 5) % 7)}px`,
  t: `${14 + ((i * 3) % 11)}s`,
  d: `-${(i * 2.3) % 18}s`,
  sway: `${((i % 2 ? 1 : -1) * (14 + ((i * 11) % 40)))}px`,
  blue: i % 4 === 3,
}));

const BUBBLES = [
  { x: "-4%", y: "62%", s: "230px", t: "19s", d: "-3s", dx: "26px" },
  { x: "88%", y: "18%", s: "170px", t: "23s", d: "-9s", dx: "-30px" },
  { x: "74%", y: "70%", s: "110px", t: "17s", d: "-6s", dx: "-18px" },
  { x: "6%", y: "14%", s: "90px", t: "21s", d: "-12s", dx: "22px" },
];

export function Deco() {
  return (
    <div className="deco" aria-hidden="true">
      {BUBBLES.map((b, i) => (
        <span key={i} className="bubble" style={{ "--x": b.x, "--y": b.y, "--s": b.s, "--t": b.t, "--d": b.d, "--dx": b.dx } as React.CSSProperties} />
      ))}
      {EMBERS.map((e, i) => (
        <span key={i} className={`ember${e.blue ? " blue" : ""}`} style={{ "--x": e.x, "--s": e.s, "--t": e.t, "--d": e.d, "--sway": e.sway } as React.CSSProperties} />
      ))}
    </div>
  );
}
