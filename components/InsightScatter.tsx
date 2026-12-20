import { ChartTable } from "./charts";

type Pt ={ id: string; label: string; color: string; x: number; y: number; tip: string };

const nice = (lo: number, hi: number) => {
  const span = hi - lo || 1;
  const step = span / 4 < 2 ? 1 : span / 4 < 5 ? 2 : span / 4 < 10 ? 5 : 10;
  return { lo: Math.floor(lo / step) * step, hi: Math.ceil(hi / step) * step, step };
};

/** Scatter with real axis ticks. Dashed lines mark the league average on each axis. */
export function InsightScatter({ points, xLabel, yLabel, ariaLabel }: { points: Pt[]; xLabel: string; yLabel: string; ariaLabel: string }) {
  const W = 560, H = 400;
  const pad = { l: 48, r: 16, t: 14, b: 44 };
  const xs = points.map((p) => p.x), ys = points.map((p) => p.y);
  const X = nice(Math.min(...xs), Math.max(...xs));
  const Y = nice(Math.min(...ys), Math.max(...ys));
  const px = (v: number) => pad.l + ((v - X.lo) * (W - pad.l - pad.r)) / (X.hi - X.lo || 1);
  const py = (v: number) => pad.t + ((Y.hi - v) * (H - pad.t - pad.b)) / (Y.hi - Y.lo || 1);
  const ticks = (a: { lo: number; hi: number; step: number }) => {
    const out: number[] = [];
    for (let v = a.lo; v <= a.hi + 1e-9; v += a.step) out.push(v);
    return out;
  };
  const mx = xs.reduce((a, b) => a + b, 0) / xs.length;
  const my = ys.reduce((a, b) => a + b, 0) / ys.length;
  return (
    <div>
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={ariaLabel} className="w-full">
      <rect x={pad.l} y={pad.t} width={W - pad.l - pad.r} height={H - pad.t - pad.b} fill="none" stroke="rgb(246 248 255 / 0.12)" />
      {ticks(X).map((v) => (
        <text key={`x${v}`} x={px(v)} y={H - pad.b + 16} textAnchor="middle" fontSize="11" fill="#b4c4f2">
          {v}
        </text>
      ))}
      {ticks(Y).map((v) => (
        <text key={`y${v}`} x={pad.l - 6} y={py(v) + 4} textAnchor="end" fontSize="11" fill="#b4c4f2">
          {v}
        </text>
      ))}
      <line x1={px(mx)} x2={px(mx)} y1={pad.t} y2={H - pad.b} stroke="rgb(246 248 255 / 0.2)" strokeDasharray="4 4" />
      <line x1={pad.l} x2={W - pad.r} y1={py(my)} y2={py(my)} stroke="rgb(246 248 255 / 0.2)" strokeDasharray="4 4" />
      {points.map((p) => (
        <g key={p.id}>
          <circle cx={px(p.x)} cy={py(p.y)} r="6" fill={p.color} fillOpacity="0.9">
            <title>{p.tip}</title>
          </circle>
          <text x={px(p.x) + (px(p.x) > W - 90 ? -9 : 9)} y={py(p.y) + 4} textAnchor={px(p.x) > W - 90 ? "end" : "start"} fontSize="11" fill="#f6f8ff">
            {p.label}
          </text>
        </g>
      ))}
      <text x={(W + pad.l) / 2} y={H - 6} textAnchor="middle" fontSize="12" fill="#b4c4f2">
        {xLabel}
      </text>
      <text transform={`translate(12 ${H / 2}) rotate(-90)`} textAnchor="middle" fontSize="12" fill="#b4c4f2">
        {yLabel}
      </text>
    </svg>
    <ChartTable caption={ariaLabel} columns={["", xLabel, yLabel]} rows={points.map((p) => [p.label, +p.x.toFixed(2), +p.y.toFixed(2)])} />
    </div>
  );
}
