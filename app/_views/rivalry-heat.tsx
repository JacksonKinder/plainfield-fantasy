import Link from "next/link";
import { getModel, manager } from "@/lib/league";
import { rivalryHeat, HEAT_WEIGHTS, type Heat } from "@/lib/narrative";
import { f1 } from "@/lib/format";
import { Chip, Plain, PageTitle, Scroll, Section, Takeaway } from "@/components/ui";

export const metadata = { title: "Rivalry heat" };

const heatColor = (s: number) => (s >= 70 ? "#ff7a93" : s >= 55 ? "#ff8433" : s >= 40 ? "#e8d86f" : "#b4c4f2");

function RivalryMap({ rows }: { rows: Heat[] }) {
  const ids = [...new Set(rows.flatMap((r) => [r.a, r.b]))].filter((id) => manager(id).active);
  const size = 660, c = size / 2, R = 190;
  const pos = new Map(ids.map((id, i) => {
    const t = (i / ids.length) * Math.PI * 2 - Math.PI / 2;
    return [id, { x: c + R * Math.cos(t), y: c + R * Math.sin(t), t }];
  }));
  const scores = rows.filter((r) => pos.has(r.a) && pos.has(r.b)).map((r) => r.score).sort((a, b) => a - b);
  const cut = scores[Math.floor(scores.length * 0.75)] ?? 0;
  const edges = rows.filter((r) => pos.has(r.a) && pos.has(r.b) && r.score >= cut).sort((a, b) => a.score - b.score);
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="mx-auto w-full max-w-[660px]" role="img" aria-label="Rivalry map: lines connect the hottest rivalries">
      {edges.map((e) => {
        const A = pos.get(e.a)!, B = pos.get(e.b)!;
        return (
          <line key={e.a + e.b} x1={A.x} y1={A.y} x2={B.x} y2={B.y} stroke={heatColor(e.score)} strokeOpacity={0.35 + e.score / 200} strokeWidth={1 + (e.score - cut) / 6}>
            <title>{`${manager(e.a).name} vs ${manager(e.b).name}: heat ${Math.round(e.score)}`}</title>
          </line>
        );
      })}
      {ids.map((id) => {
        const p = pos.get(id)!;
        const m = manager(id);
        const lx = c + (R + 22) * Math.cos(p.t), ly = c + (R + 22) * Math.sin(p.t);
        const anchor = Math.abs(Math.cos(p.t)) < 0.2 ? "middle" : Math.cos(p.t) > 0 ? "start" : "end";
        return (
          <g key={id}>
            <circle cx={p.x} cy={p.y} r={9} fill={m.color} stroke="#091a46" strokeWidth={2} />
            <text x={lx} y={ly} dy="0.35em" textAnchor={anchor} fontSize={13} fill="#f6f8ff">
              {m.name.length > 14 ? m.name.slice(0, 13) + "." : m.name}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export default function RivalryHeat() {
  const order = Object.keys(getModel().managers);
  const pairHref = (a: string, b: string) => (order.indexOf(a) < order.indexOf(b) ? `/rivalries/${a}/${b}` : `/rivalries/${b}/${a}`);
  const rows = rivalryHeat();
  const active = rows.filter((r) => manager(r.a).active && manager(r.b).active);
  const top = active.slice(0, 25);
  const W = HEAT_WEIGHTS;
  return (
    <>
      <PageTitle title="Rivalry heat" sub="Which matchups in this league actually run hot, scored from 0 to 100." />
      <Plain>
        <p>
          Each pair gets a heat score out of 100: games played (up to {W.games}), close games (up to {W.close}), playoff meetings (up to {W.playoff}),
          trades between them (up to {W.trades}) and how even the record is (up to {W.even}). The map draws the hottest quarter of rivalries between
          current managers; thicker and redder is hotter.
        </p>
      </Plain>

      <Section title="Rivalry map">
        <div className="rounded-md border border-chalk/10 bg-pitch/60 p-4">
          <RivalryMap rows={rows} />
        </div>
      </Section>

      <Section title="Hottest rivalries">
        <Scroll>
          <table className="tbl">
            <thead>
              <tr>
                <th>#</th>
                <th>Rivalry</th>
                <th className="r">Heat</th>
                <th className="r">Record</th>
                <th className="r">Games</th>
                <th className="r">Avg margin</th>
                <th className="r">Playoff meetings</th>
                <th className="r">Trades</th>
              </tr>
            </thead>
            <tbody>
              {top.map((r, i) => (
                <tr key={r.a + r.b}>
                  <td className="num text-fog">{i + 1}</td>
                  <td>
                    <Link href={pairHref(r.a, r.b)} className="hover:text-bulb">
                      <span className="font-semibold" style={{ color: manager(r.a).color }}>{manager(r.a).name}</span>
                      <span className="text-fog"> vs </span>
                      <span className="font-semibold" style={{ color: manager(r.b).color }}>{manager(r.b).name}</span>
                    </Link>
                  </td>
                  <td className="r num">
                    <span className="inline-block min-w-[3ch] rounded px-2 py-0.5 font-bold text-turf" style={{ background: heatColor(r.score) }}>
                      {Math.round(r.score)}
                    </span>
                  </td>
                  <td className="r num">
                    {r.aWins}-{r.bWins}
                    {r.ties ? `-${r.ties}` : ""}
                  </td>
                  <td className="r num">{r.games}</td>
                  <td className="r num">{f1(r.avgMargin)}</td>
                  <td className="r num">{r.playoff}</td>
                  <td className="r num">{r.trades}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Scroll>
      </Section>

      {top[0] && (
        <Section title="The hottest one, broken down">
          <div className="rounded-md border border-bulb/40 bg-pitch p-5">
            <p className="flex flex-wrap items-center gap-2 text-lg">
              <Chip id={top[0].a} /> <span className="text-fog">vs</span> <Chip id={top[0].b} />
            </p>
            <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-5">
              {(Object.keys(W) as (keyof typeof W)[]).map((k) => (
                <li key={k} className="rounded border border-chalk/10 p-3">
                  <p className="text-sm text-fog">{{ games: "Games", close: "Closeness", playoff: "Playoffs", trades: "Trades", even: "Evenness" }[k]}</p>
                  <p className="num display text-3xl">
                    {f1(top[0].parts[k])}
                    <span className="text-base text-fog"> / {W[k]}</span>
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </Section>
      )}
      {(() => {
        const hot = [...rows].sort((a, b) => b.score - a.score)[0];
        const most = [...rows].sort((a, b) => b.games - a.games)[0];
        const po = [...rows].sort((a, b) => b.playoff - a.playoff)[0];
        return (
          <Takeaway
            points={[
              hot && `${manager(hot.a).name} vs ${manager(hot.b).name} is the hottest rivalry (heat ${Math.round(hot.score)}): ${hot.aWins}-${hot.bWins}${hot.ties ? `-${hot.ties}` : ""} over ${hot.games} games.`,
              po && po.playoff > 0 && `${manager(po.a).name} and ${manager(po.b).name} have met the most in the playoffs (${po.playoff} times).`,
              most && most !== hot && `${manager(most.a).name} and ${manager(most.b).name} have played each other the most, ${most.games} games.`,
            ]}
          />
        );
      })()}
    </>
  );
}
