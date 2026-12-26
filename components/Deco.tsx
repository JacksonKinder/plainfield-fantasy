// Decorative background: drifting, tumbling footballs, an occasional pass across the screen, and rising embers. Purely visual,
// so it is hidden from screen readers and pointers, sits behind the page, and every animation stops under "reduce motion"
// (see globals.css). Positions are fixed numbers so the server and the browser always draw the same thing.
const EMBERS = Array.from({ length: 18 }, (_, i) => ({
  x: `${(i * 37 + 7) % 100}%`,
  s: `${4 + ((i * 5) % 7)}px`,
  t: `${14 + ((i * 3) % 11)}s`,
  d: `-${(i * 2.3) % 18}s`,
  sway: `${((i % 2 ? 1 : -1) * (14 + ((i * 11) % 40)))}px`,
  blue: i % 4 === 3,
}));

// Big blurred balls read as close to the camera, small sharp ones as far away.
// `wide` ones are left out below 1400px, where they would sit right behind the page title.
const BALLS: { x: string; y: string; s: string; t: string; d: string; dx: string; r: string; a: string; far: boolean; wide?: boolean }[] = [
  { x: "-4%", y: "62%", s: "230px", t: "19s", d: "-3s", dx: "26px", r: "46s", a: "-24deg", far: false },
  { x: "88%", y: "18%", s: "170px", t: "23s", d: "-9s", dx: "-30px", r: "38s", a: "32deg", far: false },
  { x: "74%", y: "70%", s: "96px", t: "17s", d: "-6s", dx: "-18px", r: "26s", a: "-48deg", far: true },
  { x: "6%", y: "14%", s: "72px", t: "21s", d: "-12s", dx: "22px", r: "30s", a: "18deg", far: true, wide: true },
  { x: "46%", y: "84%", s: "56px", t: "25s", d: "-15s", dx: "16px", r: "22s", a: "64deg", far: true },
  { x: "58%", y: "8%", s: "64px", t: "18s", d: "-1s", dx: "-14px", r: "34s", a: "-8deg", far: true },
];

function Ball() {
  return (
    <svg viewBox="0 0 120 72" className="football-svg">
      <use href="#pf-football" />
    </svg>
  );
}

const FLAKES = Array.from({ length: 26 }, (_, i) => ({
  x: `${(i * 41 + 5) % 100}%`,
  s: `${3 + ((i * 7) % 5)}px`,
  t: `${9 + ((i * 5) % 9)}s`,
  d: `-${(i * 1.7) % 12}s`,
  sway: `${(i % 2 ? 1 : -1) * (20 + ((i * 13) % 50))}px`,
}));

export function Deco() {
  return (
    <div className="deco" aria-hidden="true">
      {/* One shared football drawing: leather, white laces and the two end stripes. */}
      <svg width="0" height="0" style={{ position: "absolute" }}>
        <defs>
          <radialGradient id="pf-leather" cx="36%" cy="28%" r="82%">
            <stop offset="0" stopColor="#c47a3d" />
            <stop offset="0.5" stopColor="#8a4318" />
            <stop offset="1" stopColor="#3a1907" />
          </radialGradient>
          <symbol id="pf-football" viewBox="0 0 120 72">
            <path d="M3 36C21 3 99 3 117 36C99 69 21 69 3 36Z" fill="url(#pf-leather)" stroke="#2a1205" strokeWidth="1.5" />
            <path d="M19 17C13 28 13 44 19 55M101 17C107 28 107 44 101 55" fill="none" stroke="#f4efe6" strokeWidth="3" strokeLinecap="round" />
            <path d="M30 36H90" stroke="#f4efe6" strokeWidth="2.6" strokeLinecap="round" />
            <path d="M42 29V43M51 28.5V43.5M60 28V44M69 28.5V43.5M78 29V43" stroke="#f4efe6" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M12 26C40 12 80 12 108 26" fill="none" stroke="#fff" strokeOpacity="0.28" strokeWidth="3" strokeLinecap="round" />
          </symbol>
        </defs>
      </svg>
      {BALLS.map((b, i) => (
        <span
          key={i}
          className={`football${b.far ? " far" : ""}${b.wide ? " max-[1399px]:!hidden" : ""}`}
          style={{ "--x": b.x, "--y": b.y, "--s": b.s, "--t": b.t, "--d": b.d, "--dx": b.dx, "--r": b.r, "--a": b.a } as React.CSSProperties}
        >
          <Ball />
        </span>
      ))}
      <span className="pass">
        <span className="pass-arc">
          <Ball />
        </span>
      </span>
      {FLAKES.map((f, i) => (
        <span key={`f${i}`} className="flake" style={{ "--x": f.x, "--s": f.s, "--t": f.t, "--d": f.d, "--sway": f.sway } as React.CSSProperties} />
      ))}
      {EMBERS.map((e, i) => (
        <span key={i} className={`ember${e.blue ? " blue" : ""}`} style={{ "--x": e.x, "--s": e.s, "--t": e.t, "--d": e.d, "--sway": e.sway } as React.CSSProperties} />
      ))}
    </div>
  );
}
