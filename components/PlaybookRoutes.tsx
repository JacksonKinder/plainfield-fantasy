export type RouteGame = { season: number; week: number; aPts: number; bPts: number };
type Side = { name: string; color: string };

// A play diagram of a rivalry. A is the X on the left and B is the O on the right. Every game is a route: an arc that runs from
// the winner to the loser. A's wins arc above the line, B's wins arc below, and a taller arc is a bigger margin of victory. The
// routes are drawn in order, oldest first. Chalk on a dark board; CSS draws them (see globals.css).
export function PlaybookRoutes({ a, b, games }: { a: Side; b: Side; games: RouteGame[] }) {
  const W = 760, H = 360, y0 = H / 2, xa = 90, xb = W - 90;
  const sorted = [...games].sort((p, q) => p.season - q.season || p.week - q.week);
  const maxMargin = Math.max(30, ...sorted.map((g) => Math.abs(g.aPts - g.bPts)));
  let aCount = 0, bCount = 0;
  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="playbook w-full" role="img" aria-label={`Play diagram of ${a.name} versus ${b.name}: ${sorted.length} games`}>
        <rect x="1" y="1" width={W - 2} height={H - 2} rx="12" className="board" />
        <line x1={W / 2} x2={W / 2} y1="14" y2={H - 14} className="scrimmage" />
        <line x1={xa} x2={xb} y1={y0} y2={y0} className="midline" />
        {sorted.map((g, i) => {
          const aWon = g.aPts > g.bPts;
          const margin = Math.abs(g.aPts - g.bPts);
          const rank = aWon ? aCount++ : bCount++;
          const h = 26 + (margin / maxMargin) * 120;
          const jitter = (i % 6) * 6;
          const sx = (aWon ? xa + 18 : xb - 18) + (aWon ? jitter : -jitter);
          const ex = (aWon ? xb - 26 : xa + 26) + (aWon ? -jitter : jitter);
          const cy = aWon ? y0 - 2 * h : y0 + 2 * h; // control point; the curve peaks halfway to it
          const mx = (sx + ex) / 2;
          const tipY = y0;
          // arrowhead pointing along the end of the curve
          const dx = ex - mx, dy = tipY - cy;
          const len = Math.hypot(dx, dy) || 1;
          const ux = dx / len, uy = dy / len;
          const arrow = `M${ex} ${tipY} L${ex - ux * 11 - uy * 5} ${tipY - uy * 11 + ux * 5} L${ex - ux * 11 + uy * 5} ${tipY - uy * 11 - ux * 5}Z`;
          const color = aWon ? a.color : b.color;
          const peakY = y0 + (cy - y0) / 2;
          return (
            <g key={`${g.season}-${g.week}-${i}`} className="route" style={{ "--n": i } as React.CSSProperties}>
              <title>{`${g.season} week ${g.week}: ${a.name} ${g.aPts.toFixed(2)}, ${b.name} ${g.bPts.toFixed(2)}`}</title>
              <path d={`M${sx} ${y0} Q${mx} ${cy} ${ex} ${tipY}`} pathLength={1} className="route-line" stroke={color} />
              <path d={arrow} fill={color} className="route-head" />
              <text x={mx} y={peakY + (aWon ? -6 - (rank % 2) * 12 : 14 + (rank % 2) * 12)} textAnchor="middle" className="route-yr" fill={color}>{`'${String(g.season).slice(2)}`}</text>
            </g>
          );
        })}
        <g className="player" fill="none" strokeWidth="5" strokeLinecap="round">
          <path d={`M${xa - 16} ${y0 - 16}L${xa + 16} ${y0 + 16}M${xa + 16} ${y0 - 16}L${xa - 16} ${y0 + 16}`} stroke={a.color} />
          <circle cx={xb} cy={y0} r="17" stroke={b.color} />
        </g>
        <text x={xa} y={y0 + 44} textAnchor="middle" className="player-name" fill={a.color}>{a.name}</text>
        <text x={xb} y={y0 + 44} textAnchor="middle" className="player-name" fill={b.color}>{b.name}</text>
      </svg>
      <figcaption className="mt-2 text-sm text-fog">
        Arcs above the line are wins for {a.name}, arcs below are wins for {b.name}. A taller arc means a bigger margin. Oldest games are drawn first.
      </figcaption>
    </figure>
  );
}
