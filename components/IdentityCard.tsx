import { RARITY_STYLE, type CardData } from "@/lib/identity";
import { f1 } from "@/lib/format";

export function CardFront({ c }: { c: CardData }) {
  const r = RARITY_STYLE[c.rarity];
  return (
    <div className={`flex h-full w-full flex-col justify-between overflow-hidden rounded-2xl border-4 bg-pitch p-5 ${r.border} ${r.glow}`}>
      <div className="flex items-center justify-between text-xs uppercase tracking-widest">
        <span className="text-fog">Plainfield Fantasy</span>
        <span className="font-bold" style={{ color: r.hex }}>
          {r.label}
        </span>
      </div>
      <div className="flex flex-col items-center gap-3 text-center">
        {c.avatar ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={`https://sleepercdn.com/avatars/${c.avatar}`} alt="" width={112} height={112} loading="lazy" className="h-28 w-28 rounded-full object-cover" style={{ boxShadow: `0 0 0 4px ${c.color}` }} />
        ) : (
          <span className="grid h-28 w-28 place-items-center rounded-full text-4xl font-bold text-turf" style={{ background: c.color }}>
            {c.name.slice(0, 2).toUpperCase()}
          </span>
        )}
        <p className="display break-words text-4xl leading-none" style={{ color: c.color }}>
          {c.name}
        </p>
        <p className="break-words text-sm text-fog">{c.teamName}</p>
      </div>
      <div className="text-center">
        <p className="rounded-full border border-bulb/60 px-3 py-1 text-sm font-semibold text-bulb">{c.archetype}</p>
        <p className="mt-2 text-xs text-fog">{c.rank ? `All time rank ${c.rank}` : "Unranked, fewer than 2 seasons"}</p>
      </div>
    </div>
  );
}

export function CardBack({ c }: { c: CardData }) {
  const r = RARITY_STYLE[c.rarity];
  const row = (k: string, v: string) => (
    <div className="flex justify-between gap-3 border-b border-chalk/10 py-1.5 text-sm">
      <span className="text-fog">{k}</span>
      <span className="num break-words text-right">{v}</span>
    </div>
  );
  return (
    <div className={`flex h-full w-full flex-col overflow-hidden rounded-2xl border-4 bg-pitch p-5 ${r.border}`}>
      <p className="display text-2xl" style={{ color: c.color }}>
        {c.name}
      </p>
      <div className="mt-2">
        {row("Lifetime record", `${c.record} (${(c.winPct * 100).toFixed(1)}%)`)}
        {row("Titles", String(c.titles))}
        {row("Playoff trips", `${c.playoffs} of ${c.seasons}`)}
        {row("Best season", c.bestSeason ? `${c.bestSeason.season}, ${c.bestSeason.record}` : "-")}
        {row("Best week", c.bestWeek ? `${f1(c.bestWeek.points)} (${c.bestWeek.season} wk ${c.bestWeek.week})` : "-")}
        {row("Signature player", c.signature ? `${c.signature.name} (${c.signature.pos})` : "-")}
      </div>
      {c.signature && <p className="mt-2 text-xs text-fog">{f1(c.signature.pts)} points across {c.signature.weeks} starts, the most of any player for this manager.</p>}
    </div>
  );
}
