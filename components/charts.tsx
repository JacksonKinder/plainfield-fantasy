// Small dependency-free SVG charts. They render on the server, so they cost nothing at runtime.
import type { ReactNode } from "react";
import { f1, pct } from "@/lib/format";
import { Scrubber } from "./Scrubber";

/** The numbers behind a chart as a real table, folded under "Show data" so screen readers and curious readers can get at them. */
export function ChartTable({ caption, columns, rows }: { caption: string; columns: string[]; rows: (string | number)[][] }) {
  return (
    <details className="mt-2 text-sm text-fog">
      <summary className="cursor-pointer select-none">Show data</summary>
      <div className="mt-2 max-h-96 overflow-auto rounded-md border border-chalk/10 bg-pitch/60">
        <table className="tbl">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr>
              {columns.map((c, i) => (
                <th key={c} scope="col" className={i ? "r" : undefined}>
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(([head, ...cells], i) => (
              <tr key={i}>
                <th scope="row" className="text-left font-normal">
                  {head}
                </th>
                {cells.map((v, j) => (
                  <td key={j} className="r num">
                    {v}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

export type Series = { id: string; label: string; color: string; values: (number | null)[] };

export function Legend({ items }: { items: { label: string; color: string }[] }) {
  return (
    <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-fog">
      {items.map((i) => (
        <li key={i.label} className="flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: i.color }} />
          {i.label}
        </li>
      ))}
    </ul>
  );
}

export function LineChart({
  series,
  labels,
  height = 320,
  yMin,
  yMax,
  step = 10,
  ariaLabel,
}: {
  series: Series[];
  labels: string[];
  height?: number;
  yMin?: number;
  yMax?: number;
  step?: number;
  ariaLabel: string;
}) {
  const W = 860, H = height;
  const pad = { l: 46, r: 14, t: 12, b: 28 };
  const vals = series.flatMap((s) => s.values.filter((v): v is number => v != null));
  const lo = yMin ?? Math.floor(Math.min(...vals) / step) * step;
  const hi = yMax ?? Math.ceil(Math.max(...vals) / step) * step;
  const x = (i: number) => pad.l + (i * (W - pad.l - pad.r)) / Math.max(1, labels.length - 1);
  const y = (v: number) => pad.t + ((hi - v) * (H - pad.t - pad.b)) / (hi - lo || 1);
  const ticks = Array.from({ length: 5 }, (_, i) => lo + ((hi - lo) * i) / 4);
  const every = Math.ceil(labels.length / 14);
  return (
    <div>
      <Scrubber W={W} padL={pad.l} padR={pad.r} labels={labels} series={series.map(({ label, color, values }) => ({ label, color, values }))}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={ariaLabel} className="chart w-full">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke="rgb(246 248 255 / 0.1)" />
            <text x={pad.l - 8} y={y(t) + 4} textAnchor="end" fontSize="11" fill="#b4c4f2">
              {Math.round(t)}
            </text>
          </g>
        ))}
        {labels.map((l, i) =>
          i % every === 0 ? (
            <text key={i} x={x(i)} y={H - 8} textAnchor="middle" fontSize="11" fill="#b4c4f2">
              {l}
            </text>
          ) : null,
        )}
        {series.map((s, n) => {
          let d = "";
          let pen = false;
          s.values.forEach((v, i) => {
            if (v == null) {
              pen = false;
              return;
            }
            d += `${pen ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)} `;
            pen = true;
          });
          return (
            <path key={s.id} d={d} pathLength={1} style={{ "--n": n } as React.CSSProperties} fill="none" stroke={s.color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" className="line">
              <title>{s.label}</title>
            </path>
          );
        })}
      </svg>
      </Scrubber>
      <Legend items={series.map((s) => ({ label: s.label, color: s.color }))} />
      <ChartTable
        caption={ariaLabel}
        columns={["", ...series.map((s) => s.label)]}
        rows={labels.map((l, i) => [l, ...series.map((s) => (s.values[i] == null ? "none" : f1(s.values[i]!)))])}
      />
    </div>
  );
}

export function Scatter({
  points,
  xLabel,
  yLabel,
  ariaLabel,
}: {
  points: { id: string; label: string; color: string; x: number; y: number }[];
  xLabel: string;
  yLabel: string;
  ariaLabel: string;
}) {
  const W = 860, H = 380;
  const pad = { l: 56, r: 24, t: 16, b: 40 };
  const xs = points.map((p) => p.x), ys = points.map((p) => p.y);
  const x0 = Math.floor(Math.min(...xs) / 50) * 50, x1 = Math.ceil(Math.max(...xs) / 50) * 50;
  const y0 = Math.floor(Math.min(...ys) / 50) * 50, y1 = Math.ceil(Math.max(...ys) / 50) * 50;
  const X = (v: number) => pad.l + ((v - x0) * (W - pad.l - pad.r)) / (x1 - x0 || 1);
  const Y = (v: number) => pad.t + ((y1 - v) * (H - pad.t - pad.b)) / (y1 - y0 || 1);
  return (
    <div>
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={ariaLabel} className="w-full">
      <rect x={pad.l} y={pad.t} width={W - pad.l - pad.r} height={H - pad.t - pad.b} fill="none" stroke="rgb(246 248 255 / 0.12)" />
      <line x1={X((x0 + x1) / 2)} x2={X((x0 + x1) / 2)} y1={pad.t} y2={H - pad.b} stroke="rgb(246 248 255 / 0.1)" strokeDasharray="4 4" />
      <line x1={pad.l} x2={W - pad.r} y1={Y((y0 + y1) / 2)} y2={Y((y0 + y1) / 2)} stroke="rgb(246 248 255 / 0.1)" strokeDasharray="4 4" />
      {points.map((p) => (
        <g key={p.id}>
          <circle cx={X(p.x)} cy={Y(p.y)} r="7" fill={p.color} fillOpacity="0.9">
            <title>{`${p.label}: ${p.x.toFixed(0)} scored, ${p.y.toFixed(0)} allowed`}</title>
          </circle>
          <text x={X(p.x) + 10} y={Y(p.y) + 4} fontSize="11" fill="#f6f8ff">
            {p.label}
          </text>
        </g>
      ))}
      <text x={W / 2} y={H - 6} textAnchor="middle" fontSize="12" fill="#b4c4f2">
        {xLabel}
      </text>
      <text transform={`translate(14 ${H / 2}) rotate(-90)`} textAnchor="middle" fontSize="12" fill="#b4c4f2">
        {yLabel}
      </text>
    </svg>
    <ChartTable caption={ariaLabel} columns={["", xLabel, yLabel]} rows={points.map((p) => [p.label, p.x.toFixed(0), p.y.toFixed(0)])} />
    </div>
  );
}

/** A small radar for one team. Values are already scaled 0 to 1 against the best team in the league. */
export function Radar({ axes, values, color, size = 180, label }: { axes: string[]; values: number[]; color: string; size?: number; label: string }): ReactNode {
  const c = size / 2, R = size / 2 - 26;
  const pt = (i: number, v: number) => {
    const a = (Math.PI * 2 * i) / axes.length - Math.PI / 2;
    return [c + Math.cos(a) * R * v, c + Math.sin(a) * R * v] as const;
  };
  const ring = (v: number) => axes.map((_, i) => pt(i, v).join(",")).join(" ");
  return (
    <div>
    <svg viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label} className="w-full">
      {[0.5, 1].map((v) => (
        <polygon key={v} points={ring(v)} fill="none" stroke="rgb(246 248 255 / 0.15)" />
      ))}
      {axes.map((a, i) => {
        const [x, y] = pt(i, 1.2);
        return (
          <text key={a} x={x} y={y + 3} textAnchor="middle" fontSize="10" fill="#b4c4f2">
            {a}
          </text>
        );
      })}
      <polygon points={values.map((v, i) => pt(i, Math.max(0.05, v)).join(",")).join(" ")} fill={color} fillOpacity="0.35" stroke={color} strokeWidth="2" />
    </svg>
    <ChartTable caption={label} columns={["", "Share of league best"]} rows={axes.map((a, i) => [a, pct(values[i])])} />
    </div>
  );
}
