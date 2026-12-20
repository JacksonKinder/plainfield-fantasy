/** A tiny rank-over-time line. Rank 1 sits at the top. The dashed line marks the playoff cut. */
export function RankSpark({ ranks, teams, cutoff, color, label }: { ranks: number[]; teams: number; cutoff?: number; color: string; label: string }) {
  const W = 240, H = 70, L = 22, P = 6;
  const x = (i: number) => L + (ranks.length < 2 ? 0 : (i * (W - L - P)) / (ranks.length - 1));
  const y = (r: number) => P + ((r - 1) * (H - 2 * P)) / Math.max(1, teams - 1);
  const pts = ranks.map((r, i) => `${x(i).toFixed(1)},${y(r).toFixed(1)}`).join(" ");
  const last = ranks.length - 1;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={`${label}. Rank week by week: ${ranks.join(", ")}`} className="block">
      <text x={0} y={y(1) + 3} fontSize="9" fill="var(--color-fog)">1st</text>
      <text x={0} y={y(teams) + 3} fontSize="9" fill="var(--color-fog)">{teams}th</text>
      {cutoff ? <line x1={L} x2={W - P} y1={y(cutoff + 0.5)} y2={y(cutoff + 0.5)} stroke="var(--color-fog)" strokeDasharray="3 3" strokeOpacity="0.6" /> : null}
      <polyline points={pts} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={x(0)} cy={y(ranks[0])} r="2.5" fill={color} />
      <circle cx={x(last)} cy={y(ranks[last])} r="4" fill={color} />
    </svg>
  );
}
