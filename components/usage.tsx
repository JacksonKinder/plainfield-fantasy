import type { Line } from "@/lib/nfl";
import { signed } from "@/lib/format";
import { Chip, Scroll } from "@/components/ui";

export function UsageTable({ rows, owner = false }: { rows: Line[]; owner?: boolean }) {
  return (
    <Scroll>
      <table className="tbl">
        <thead>
          <tr>
            <th>Player</th>
            {owner && <th>Owner</th>}
            <th className="r">Games</th>
            <th className="r">Points a game</th>
            <th className="r">Last 4</th>
            <th className="r">Expected</th>
            <th className="r">Over / under</th>
            <th className="r">Targets</th>
            <th className="r">Carries</th>
            <th className="r">Target share</th>
            <th className="r">Snaps</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((l) => (
            <tr key={l.gsis}>
              <td>
                <span className="font-semibold">{l.name}</span> <span className="text-fog">{l.pos} · {l.team}</span>
                {l.injury && <span className="ml-2 rounded bg-loss/20 px-1.5 py-0.5 text-xs text-loss">{l.injury}</span>}
              </td>
              {owner && <td>{l.ownerId ? <Chip id={l.ownerId} /> : <span className="text-fog">free agent</span>}</td>}
              <td className="r num">{l.games}</td>
              <td className="r num font-semibold">{l.ppg.toFixed(1)}</td>
              <td className={`r num ${l.trend > 2 ? "text-win" : l.trend < -2 ? "text-loss" : ""}`}>{l.last4.toFixed(1)}</td>
              <td className="r num">{l.expPg.toFixed(1)}</td>
              <td className={`r num font-semibold ${l.gapPg > 1.5 ? "text-bulb" : l.gapPg < -1.5 ? "text-fog" : ""}`}>{signed(l.gapPg)}</td>
              <td className="r num">{l.pos === "QB" ? `${l.att4.toFixed(0)} att` : l.tgt4.toFixed(1)}</td>
              <td className="r num">{l.car4.toFixed(1)}</td>
              <td className="r num">{l.pos === "QB" ? "-" : `${l.share4.toFixed(0)}%`}</td>
              <td className="r num">{l.snap4 == null ? "-" : `${l.snap4.toFixed(0)}%`}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Scroll>
  );
}
