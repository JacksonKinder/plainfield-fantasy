import { ChartTable } from "./charts";

export type DriveRow = { id: string; label: string; color: string; steps: (1 | 0 | -1)[]; record: string };

// "Season drives": one strip per team. The line climbs a step on every win and drops one on every loss (wins minus losses, week by
// week), so a hot streak reads like a drive down the field. All strips share one scale, so they can be compared. The line draws
// itself and the dots light up along it (CSS only; see globals.css).
export function DriveChart({ rows }: { rows: DriveRow[] }) {
  const W = 900, H = 52, padX = 12, padY = 8;
  const cums = rows.map((r) => {
    let c = 0;
    return r.steps.map((s) => (c += s));
  });
  const all = cums.flat().concat(0);
  const lo = Math.min(...all), hi = Math.max(...all);
  const n = Math.max(...rows.map((r) => r.steps.length), 1) + 1;
  const x = (i: number) => padX + (i * (W - padX * 2)) / (n - 1);
  const y = (v: number) => padY + ((hi - v) * (H - padY * 2)) / (hi - lo || 1);
  const zero = y(0);
  const result = (s: 1 | 0 | -1) => (s === 1 ? "W" : s === -1 ? "L" : "T");
  return (
    <div>
    <ul className="space-y-2">
      {rows.map((r, ri) => {
        const pts = [{ i: 0, v: 0 }, ...cums[ri].map((v, k) => ({ i: k + 1, v }))];
        const d = pts.map((p, k) => `${k ? "L" : "M"}${x(p.i).toFixed(1)} ${y(p.v).toFixed(1)}`).join(" ");
        return (
          <li key={r.id} className="drive-row grid grid-cols-[7.5rem_1fr_3.5rem] items-center gap-3 rounded-md px-2 py-1" style={{ "--r": ri } as React.CSSProperties}>
            <span className="truncate text-sm font-semibold" style={{ color: r.color }}>{r.label}</span>
            <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`${r.label}: ${r.record}, wins minus losses by week`}>
              <line x1={padX} x2={W - padX} y1={zero} y2={zero} stroke="rgb(246 248 255 / 0.22)" strokeDasharray="3 4" />
              <path d={d} pathLength={1} fill="none" stroke={r.color} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" className="drive-line" />
              {cums[ri].map((v, i) => (
                <circle
                  key={i}
                  cx={x(i + 1)}
                  cy={y(v)}
                  r={3.6}
                  className="drive-dot"
                  style={{ "--k": i } as React.CSSProperties}
                  fill={r.steps[i] === 1 ? "#ff8433" : r.steps[i] === -1 ? "none" : "#b4c4f2"}
                  stroke={r.steps[i] === -1 ? "#38c8ff" : "none"}
                  strokeWidth="1.6"
                />
              ))}
            </svg>
            <span className="num text-right text-sm font-semibold">{r.record}</span>
          </li>
        );
      })}
    </ul>
    <ChartTable
      caption="Each team's result week by week"
      columns={["", "Record", ...Array.from({ length: n - 1 }, (_, i) => `Wk ${i + 1}`)]}
      rows={rows.map((r) => [r.label, r.record, ...Array.from({ length: n - 1 }, (_, i) => (r.steps[i] == null ? "" : result(r.steps[i])))])}
    />
    </div>
  );
}
