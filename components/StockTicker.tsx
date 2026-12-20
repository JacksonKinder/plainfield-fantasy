"use client";

import { useState } from "react";
import type { StockPoint, StockTeam } from "@/lib/stock";
import { ChartTable } from "./charts";

type Frame = { weeks: number[]; playoffStart: number; yMin: number; yMax: number };

const FAINT = "rgb(246 248 255 / 0.35)";

/** Path through the points, lifting the pen over missing values and skipped weeks (a playoff bye). */
function path(points: StockPoint[], value: (p: StockPoint) => number | null, x: (w: number) => number, y: (v: number) => number) {
  let d = "";
  let last: number | null = null;
  for (const p of points) {
    const v = value(p);
    if (v == null) {
      last = null;
      continue;
    }
    d += `${last != null && p.week === last + 1 ? "L" : "M"}${x(p.week).toFixed(1)} ${y(v).toFixed(1)} `;
    last = p.week;
  }
  return d;
}

function StockChart({ team, frame, big }: { team: StockTeam; frame: Frame; big: boolean }) {
  const { weeks, playoffStart, yMin, yMax } = frame;
  const W = big ? 860 : 280, H = big ? 320 : 110;
  const pad = big ? { l: 46, r: 16, t: 26, b: 28 } : { l: 4, r: 4, t: 6, b: 6 };
  const first = weeks[0], lastWeek = weeks[weeks.length - 1];
  const x = (w: number) => pad.l + ((w - first) * (W - pad.l - pad.r)) / Math.max(1, lastWeek - first);
  const y = (v: number) => pad.t + ((yMax - v) * (H - pad.t - pad.b)) / (yMax - yMin || 1);
  const ticks = Array.from({ length: 5 }, (_, i) => yMin + ((yMax - yMin) * i) / 4);
  const step = (W - pad.l - pad.r) / Math.max(1, lastWeek - first);
  const showPlayoffs = lastWeek >= playoffStart;
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label={`${team.name}: lineup strength and actual score by week`}
      className="w-full"
    >
      {showPlayoffs && (
        <g>
          <rect x={x(playoffStart) - step / 2} y={pad.t} width={W - pad.r - (x(playoffStart) - step / 2)} height={H - pad.t - pad.b} fill="rgb(255 132 51 / 0.06)" />
          {big && (
            <text x={x(playoffStart) - step / 2 + 6} y={pad.t - 8} fontSize="11" fill="#b4c4f2">
              Playoffs
            </text>
          )}
        </g>
      )}
      {big &&
        ticks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke="rgb(246 248 255 / 0.1)" />
            <text x={pad.l - 8} y={y(t) + 4} textAnchor="end" fontSize="11" fill="#b4c4f2">
              {Math.round(t)}
            </text>
          </g>
        ))}
      {big &&
        weeks.map((w) => (
          <text key={w} x={x(w)} y={H - 8} textAnchor="middle" fontSize="11" fill="#b4c4f2">
            {w}
          </text>
        ))}
      <path d={path(team.points, (p) => p.actual, x, y)} fill="none" stroke={FAINT} strokeWidth={big ? 1.5 : 1} strokeDasharray="4 3" strokeLinejoin="round" />
      <path d={path(team.points, (p) => p.strength, x, y)} fill="none" stroke={team.color} strokeWidth={big ? 2.5 : 2} strokeLinejoin="round" strokeLinecap="round" />
      {big &&
        team.points.map((p) => {
          if (p.strength == null) return null;
          const trade = p.moves.some((m) => m.kind === "trade");
          const add = p.moves.some((m) => m.kind === "add");
          const tip = [`Week ${p.week}: strength ${p.strength.toFixed(1)}, scored ${p.actual.toFixed(1)}`, ...p.moves.map((m) => m.text)].join("\n");
          const cx = x(p.week), cy = y(p.strength);
          return (
            <g key={p.week}>
              <title>{tip}</title>
              {trade || add ? (
                <>
                  <circle cx={cx} cy={cy} r="9" fill="#091a46" stroke={team.color} strokeWidth="1.5" />
                  <text x={cx} y={cy + 4} textAnchor="middle" fontSize="12" fontWeight="700" fill={trade ? "#ff8433" : "#f6f8ff"}>
                    {trade ? "T" : "+"}
                  </text>
                </>
              ) : (
                <circle cx={cx} cy={cy} r="3.5" fill={team.color} />
              )}
            </g>
          );
        })}
    </svg>
  );
}

const net = (t: StockTeam) => {
  const pts = t.points.filter((p) => p.strength != null);
  return pts.length ? pts[pts.length - 1].strength! - pts[0].strength! : 0;
};

export function StockTicker({ teams, frame, start }: { teams: StockTeam[]; frame: Frame; start: string }) {
  const [id, setId] = useState(start);
  const team = teams.find((t) => t.ownerId === id) ?? teams[0];
  return (
    <div>
      <label className="inline-block max-w-full">
        <span className="mb-1 block text-sm text-fog">Team</span>
        <select value={team.ownerId} onChange={(e) => setId(e.target.value)} className="max-w-full rounded-md border border-chalk/20 bg-pitch px-3 py-2">
          {teams.map((t) => (
            <option key={t.ownerId} value={t.ownerId}>
              {t.rank}. {t.name} ({t.teamName})
            </option>
          ))}
        </select>
      </label>
      <div className="mt-4 rounded-md border border-chalk/10 bg-pitch/60 p-4">
        <p aria-live="polite" className="text-lg">
          <span className="font-semibold" style={{ color: team.color }}>
            {team.name}
          </span>{" "}
          <span className="text-fog">{team.teamName}</span>
        </p>
        <StockChart team={team} frame={frame} big />
        <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-fog">
          <li className="flex items-center gap-1.5">
            <span className="inline-block h-0.5 w-5" style={{ background: team.color }} />
            Lineup strength
          </li>
          <li className="flex items-center gap-1.5">
            <span className="inline-block w-5 border-t border-dashed" style={{ borderColor: FAINT }} />
            Actual score
          </li>
          <li>
            <span className="font-bold text-bulb">T</span> trade
          </li>
          <li>
            <span className="font-bold text-chalk">+</span> waiver or free-agent add
          </li>
          <li>Hover a point for the week and its moves</li>
        </ul>
        <ChartTable
          caption={`${team.name}: lineup strength and actual score by week`}
          columns={["", "Lineup strength", "Actual score", "Moves"]}
          rows={team.points.map((p) => [`Wk ${p.week}`, p.strength == null ? "none" : p.strength.toFixed(1), p.actual.toFixed(1), p.moves.length])}
        />
      </div>
      <ul className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {teams.map((t) => {
          const n = net(t);
          return (
            <li key={t.ownerId}>
              <button
                type="button"
                onClick={() => setId(t.ownerId)}
                aria-pressed={t.ownerId === team.ownerId}
                className={`w-full rounded-md border p-3 text-left transition-colors ${
                  t.ownerId === team.ownerId ? "border-bulb bg-sideline" : "border-chalk/10 bg-pitch/60 hover:border-chalk/40"
                }`}
              >
                <span className="flex items-baseline justify-between gap-2 text-sm">
                  <span className="truncate font-semibold" style={{ color: t.color }}>
                    {t.rank}. {t.name}
                  </span>
                  <span className={`num shrink-0 ${n >= 0 ? "text-win" : "text-loss"}`}>
                    {n > 0 ? "+" : ""}
                    {n.toFixed(1)}
                  </span>
                </span>
                <StockChart team={t} frame={frame} big={false} />
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
