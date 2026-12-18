import { churnRows, churnSummary, EARLY_LAST_WEEK } from "@/lib/churn";
import { manager } from "@/lib/league";
import { Chip, PageTitle, Plain, Scroll, Section, Takeaway } from "@/components/ui";
import { f1, f2, pct } from "@/lib/format";

export const metadata = { title: "Roster churn vs winning" };

/** Plain words for a correlation. */
function strength(r: number) {
  const a = Math.abs(r);
  const dir = r > 0 ? "positive" : "negative";
  if (a < 0.1) return "No real link";
  if (a < 0.3) return `A weak ${dir} link`;
  if (a < 0.5) return `A moderate ${dir} link`;
  return `A strong ${dir} link`;
}

function ChurnScatter() {
  const rows = churnRows();
  const W = 860, H = 380;
  const pad = { l: 56, r: 20, t: 16, b: 40 };
  const maxX = Math.ceil(Math.max(...rows.map((r) => r.moves)) / 10) * 10;
  const X = (v: number) => pad.l + (v / maxX) * (W - pad.l - pad.r);
  const Y = (v: number) => pad.t + (1 - v) * (H - pad.t - pad.b);
  const ticks = [0, 0.25, 0.5, 0.75, 1];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Each team-season's moves against its all-play win rate" className="w-full">
      <rect x={pad.l} y={pad.t} width={W - pad.l - pad.r} height={H - pad.t - pad.b} fill="none" stroke="rgb(246 248 255 / 0.12)" />
      {ticks.map((t) => (
        <g key={t}>
          <line x1={pad.l} x2={W - pad.r} y1={Y(t)} y2={Y(t)} stroke="rgb(246 248 255 / 0.08)" />
          <text x={pad.l - 8} y={Y(t) + 4} textAnchor="end" fontSize="11" fill="#b4c4f2">
            {Math.round(t * 100)}%
          </text>
        </g>
      ))}
      {Array.from({ length: maxX / 10 + 1 }, (_, i) => i * 10).map((v) => (
        <text key={v} x={X(v)} y={H - 22} textAnchor="middle" fontSize="11" fill="#b4c4f2">
          {v}
        </text>
      ))}
      {rows.map((r) => (
        <circle key={`${r.season}-${r.ownerId}`} cx={X(r.moves)} cy={Y(r.allPlay)} r={r.finish === 1 ? 8 : 5.5} fill={manager(r.ownerId).color} fillOpacity={0.85} stroke={r.finish === 1 ? "#ff8433" : "none"} strokeWidth={2.5}>
          <title>{`${manager(r.ownerId).name} ${r.season}: ${r.moves} moves, ${(r.allPlay * 100).toFixed(1)}% all-play${r.finish === 1 ? ", champion" : ""}`}</title>
        </circle>
      ))}
      <text x={W / 2} y={H - 4} textAnchor="middle" fontSize="12" fill="#b4c4f2">
        Moves in the regular season (adds plus trades)
      </text>
      <text transform={`translate(14 ${H / 2}) rotate(-90)`} textAnchor="middle" fontSize="12" fill="#b4c4f2">
        All-play win rate
      </text>
    </svg>
  );
}

export default function Churn() {
  const rows = churnRows();
  const s = churnSummary();
  const busiest = [...rows].sort((a, b) => b.moves - a.moves)[0];
  const calmest = [...rows].sort((a, b) => a.moves - b.moves)[0];
  return (
    <>
      <PageTitle title="Roster churn vs winning" sub="Does making lots of moves actually win anything?" />
      <Plain>
        <p>
          <strong>Moves</strong> are regular-season waiver claims, free-agent adds and trades. <strong>Turnover</strong> is the share of a team&apos;s
          starting points from players it did not draft. Winning is the <strong>all-play win rate</strong>: how often a team&apos;s score beat every
          other team that week, which removes schedule luck.
        </p>
        <p>
          Links are correlations from -1 to 1: near 0 is no link, about 0.3 weak to moderate, 0.5+ strong. With {rows.length} team-seasons, under about
          0.25 could be chance. Teams that start badly make more moves, so the early-move test splits the season at week {EARLY_LAST_WEEK}.
        </p>
      </Plain>

      <div className="mt-8 grid gap-4 md:grid-cols-3">
        <div className="rounded-md border border-chalk/10 bg-pitch/60 p-4">
          <p className="text-sm text-fog">Moves vs all-play</p>
          <p className="num text-3xl font-bold">{f2(s.all.movesVsAllPlay)}</p>
          <p className="mt-1 text-sm text-fog">{strength(s.all.movesVsAllPlay)}</p>
        </div>
        <div className="rounded-md border border-chalk/10 bg-pitch/60 p-4">
          <p className="text-sm text-fog">Slow starts vs early moves</p>
          <p className="num text-3xl font-bold">{f2(s.all.earlyBadVsEarlyMoves)}</p>
          <p className="mt-1 text-sm text-fog">Negative means worse early teams made more early moves.</p>
        </div>
        <div className="rounded-md border border-chalk/10 bg-pitch/60 p-4">
          <p className="text-sm text-fog">Early moves vs the rest of the season</p>
          <p className="num text-3xl font-bold">{f2(s.all.earlyMovesVsLateAdj)}</p>
          <p className="mt-1 text-sm text-fog">After allowing for early form. {strength(s.all.earlyMovesVsLateAdj)}.</p>
        </div>
      </div>

      <Section title="Every team-season">
        <ChurnScatter />
        <p className="mt-2 text-sm text-fog">
          Each dot is a team-season in its manager&apos;s color; champions are larger with a gold ring. The busiest season was{" "}
          {manager(busiest.ownerId).name} in {busiest.season} with {busiest.moves} moves; the quietest was {manager(calmest.ownerId).name} in{" "}
          {calmest.season} with {calmest.moves}.
        </p>
      </Section>

      <Section title="By how busy teams were">
        <Scroll>
          <table className="tbl">
            <thead>
              <tr>
                <th>Group</th>
                <th className="r">Moves</th>
                <th className="r">Team-seasons</th>
                <th className="r">All-play</th>
                <th className="r">Made playoffs</th>
                <th className="r">Titles</th>
              </tr>
            </thead>
            <tbody>
              {s.quartiles.map((q) => (
                <tr key={q.label}>
                  <td>{q.label}</td>
                  <td className="r num">
                    {q.from} to {q.to}
                  </td>
                  <td className="r num">{q.teams}</td>
                  <td className="r num">{pct(q.allPlay)}</td>
                  <td className="r num">{pct(q.playoffRate)}</td>
                  <td className="r num">{q.titles}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Scroll>
        <p className="mt-2 text-sm text-fog">Team-seasons split into four equal groups by moves. Titles only count finished seasons.</p>
      </Section>

      <Section title="Season by season">
        <Scroll>
          <table className="tbl">
            <thead>
              <tr>
                <th>Season</th>
                <th className="r">Moves vs all-play</th>
                <th className="r">Turnover vs all-play</th>
                <th className="r">Early moves vs rest of season</th>
              </tr>
            </thead>
            <tbody>
              {s.byYear.map((y) => (
                <tr key={y.year}>
                  <td className="num">{y.year}</td>
                  <td className="r num">{f2(y.movesVsAllPlay)}</td>
                  <td className="r num">{f2(y.turnoverVsAllPlay)}</td>
                  <td className="r num">{f2(y.earlyMovesVsLateAdj)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Scroll>
        <p className="mt-2 text-sm text-fog">Each season has only 12 teams, so single-season numbers swing a lot.</p>
      </Section>

      <Section title="Each manager's habits">
        <Scroll>
          <table className="tbl">
            <thead>
              <tr>
                <th>Manager</th>
                <th className="r">Seasons</th>
                <th className="r">Moves a season</th>
                <th className="r">Turnover</th>
                <th className="r">All-play</th>
              </tr>
            </thead>
            <tbody>
              {s.managers.map((m) => (
                <tr key={m.ownerId}>
                  <td>
                    <Chip id={m.ownerId} />
                  </td>
                  <td className="r num">{m.seasons}</td>
                  <td className="r num">{f1(m.moves)}</td>
                  <td className="r num">{pct(m.turnover)}</td>
                  <td className="r num">{pct(m.allPlay)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Scroll>
      </Section>
      <Takeaway
        points={[
          Math.abs(s.all.movesVsAllPlay) < 0.25
            ? `Teams that make more moves do not win more: the link between moves and all-play win rate is ${f2(s.all.movesVsAllPlay)}, which is within chance.`
            : `More moves go with ${s.all.movesVsAllPlay > 0 ? "more" : "fewer"} wins: ${strength(s.all.movesVsAllPlay).toLowerCase()} (${f2(s.all.movesVsAllPlay)}).`,
          `${manager(busiest.ownerId).name} made the most moves in one season (${busiest.moves}, in ${busiest.season}), and ${manager(calmest.ownerId).name} the fewest (${calmest.moves}, in ${calmest.season}).`,
          Math.abs(s.all.earlyMovesVsLateAdj) < 0.25 && "Early-season moves do not predict a better second half once early form is accounted for, so a busy September is not a plan.",
        ]}
      />
    </>
  );
}
