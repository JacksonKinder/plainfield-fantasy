import type { PricedPlayer } from "@/lib/market";
import { f1 } from "@/lib/format";
import { PlayerLink } from "@/components/ui";

/** Traded players with their price at the trade, for the trade market and deadline pages. */
export function MarketPlayers({ list }: { list: PricedPlayer[] }) {
  if (!list.length) return <span className="text-fog">nobody</span>;
  return (
    <>
      {list.map((p, i) => (
        <span key={p.pid}>
          {i > 0 && ", "}
          <PlayerLink pid={p.pid} name={p.name} pos={p.pos} />{" "}
          <span className="num text-fog">{p.price == null ? "(unpriced)" : `(${f1(p.price)})`}</span>
        </span>
      ))}
    </>
  );
}
