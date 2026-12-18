// A tug-of-war bar for a live matchup: the orange side grows as the left team's win chance rises. The chance is a rough estimate
// from the point gap alone (a 30-point lead is about 84%); it knows nothing about who still has players to play.
// No hooks, so it works in both server and client components. The slide from 50% is pure CSS.
export function winChance(a: number, b: number): number {
  if (a + b === 0) return 0.5;
  return 1 / (1 + Math.exp(-(a - b) / 18));
}

export function TugBar({ a, b }: { a: number; b: number }) {
  const live = a + b > 0;
  const pct = Math.round(winChance(a, b) * 100);
  return (
    <div className="tug col-span-2 sm:col-span-3" role="img" aria-label={`Win chance estimate: ${pct}% left team, ${100 - pct}% right team`}>
      <div className="tug-track">
        <div className="tug-left" style={{ "--w": `${pct}%` } as React.CSSProperties} />
      </div>
      <div className="mt-1 flex items-center justify-between text-xs text-fog num">
        <span>{pct}%</span>
        <span className="flex items-center gap-1.5">
          {live ? (
            <>
              <span className="live-dot" /> <b className="tracking-widest text-bulb">LIVE</b>
            </>
          ) : (
            "Not started"
          )}
          <span> · win chance (estimate)</span>
        </span>
        <span>{100 - pct}%</span>
      </div>
    </div>
  );
}
