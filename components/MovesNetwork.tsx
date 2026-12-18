import { manager } from "@/lib/league";
import { Legend } from "@/components/charts";

type Edge = { a: string; b: string; n: number; ahead: string | null };

const initials = (id: string) => manager(id).name.slice(0, 2).toUpperCase();

/** Managers on a circle. Line width is the trade count; line color is the manager who came out ahead. */
export function MovesNetwork({ edges }: { edges: Edge[] }) {
  const ids = [...new Set(edges.flatMap((e) => [e.a, e.b]))];
  if (!ids.length) return <p className="text-fog">No two-team trades yet.</p>;
  const C = 300, R = 235;
  const pos = new Map(ids.map((id, i) => [id, { x: C + R * Math.cos((2 * Math.PI * i) / ids.length - Math.PI / 2), y: C + R * Math.sin((2 * Math.PI * i) / ids.length - Math.PI / 2) }]));
  const max = Math.max(...edges.map((e) => e.n));
  return (
    <div>
      <svg viewBox="0 0 600 600" role="img" aria-label="Trade network. Each line joins two managers who traded. Thicker lines mean more trades. Line color shows who came out ahead." className="mx-auto w-full max-w-[640px]">
        {edges.map((e) => {
          const p = pos.get(e.a)!, q = pos.get(e.b)!;
          return (
            <line key={`${e.a}${e.b}`} x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke={e.ahead ? manager(e.ahead).color : "#b4c4f2"} strokeWidth={2 + (9 * e.n) / max} strokeOpacity="0.7" strokeLinecap="round">
              <title>{`${manager(e.a).name} and ${manager(e.b).name}: ${e.n} ${e.n === 1 ? "trade" : "trades"}${e.ahead ? `, ${manager(e.ahead).name} ahead` : ", even"}`}</title>
            </line>
          );
        })}
        {ids.map((id) => {
          const p = pos.get(id)!;
          return (
            <g key={id}>
              <circle cx={p.x} cy={p.y} r="22" fill={manager(id).color} stroke="#091a46" strokeWidth="3" />
              <text x={p.x} y={p.y + 5} textAnchor="middle" fontSize="15" fontWeight="700" fill="#091a46">
                {initials(id)}
              </text>
            </g>
          );
        })}
      </svg>
      <Legend items={ids.map((id) => ({ label: `${initials(id)} ${manager(id).name}`, color: manager(id).color }))} />
    </div>
  );
}
