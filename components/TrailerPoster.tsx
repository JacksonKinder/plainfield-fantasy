import Link from "next/link";
import type { TrailerGame, TrailerSide } from "@/lib/awards";

const f1 = (n: number) => n.toFixed(1);
const f2 = (n: number) => n.toFixed(2);

function Side({ s, win }: { s: TrailerSide; win: boolean }) {
  return (
    <div className="flex min-w-0 flex-col items-center gap-2 text-center">
      {s.avatar ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={s.avatar} alt="" width={72} height={72} loading="lazy" className="h-[72px] w-[72px] rounded-full object-cover" style={{ boxShadow: `0 0 0 3px ${s.color}` }} />
      ) : (
        <span className="grid h-[72px] w-[72px] place-items-center rounded-full text-xl font-bold text-turf" style={{ background: s.color }}>
          {s.name.slice(0, 2).toUpperCase()}
        </span>
      )}
      <p className="display break-words text-3xl leading-none sm:text-4xl" style={{ color: s.color }}>{s.name}</p>
      <p className="break-words text-xs text-fog">{s.team}</p>
      {win && <p className="text-xs font-semibold uppercase tracking-wide text-bulb">Winner</p>}
    </div>
  );
}

export function TrailerPoster({ g }: { g: TrailerGame }) {
  const stat = (label: string, a: string, b: string) => (
    <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-baseline gap-2 border-t border-chalk/10 py-2 text-sm">
      <span className="num break-words text-right">{a}</span>
      <span className="text-center text-xs uppercase tracking-wide text-fog">{label}</span>
      <span className="num break-words">{b}</span>
    </div>
  );
  return (
    <article className="min-w-0 overflow-hidden rounded-lg border border-bulb/40 bg-gradient-to-b from-pitch to-turf p-5 sm:p-7">
      <p className="text-center text-xs font-semibold uppercase tracking-[0.3em] text-bulb">
        {g.year} · Week {g.week} · {g.label}
      </p>
      <p className="display mx-auto mt-3 max-w-[22ch] break-words text-center text-3xl text-chalk sm:text-4xl">{g.tagline}</p>

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-start gap-3">
        <Side s={g.a} win={g.winner === g.a.id} />
        <span className="display pt-6 text-3xl text-fog">vs</span>
        <Side s={g.b} win={g.winner === g.b.id} />
      </div>

      <div className="mt-6 text-center">
        {g.played && g.a.score != null && g.b.score != null ? (
          <p className="num text-2xl">
            Final <span className="font-bold">{f2(g.a.score)}</span> to <span className="font-bold">{f2(g.b.score)}</span>
          </p>
        ) : (
          <p className="display text-2xl text-bulb">Coming this week</p>
        )}
      </div>

      <div className="mt-4">
        {stat(
          "All-time",
          `${g.a.seriesWins} ${g.a.seriesWins === 1 ? "win" : "wins"}`,
          `${g.b.seriesWins} ${g.b.seriesWins === 1 ? "win" : "wins"}${g.ties ? `, ${g.ties} tied` : ""}`,
        )}
        {stat("Last 3 avg", g.a.form == null ? "n/a" : f1(g.a.form), g.b.form == null ? "n/a" : f1(g.b.form))}
        {stat("Win chance", g.a.winChance == null ? "n/a" : `${Math.round(g.a.winChance * 100)}%`, g.b.winChance == null ? "n/a" : `${Math.round(g.b.winChance * 100)}%`)}
        {stat("Biggest win", g.biggestA ?? "none yet", g.biggestB ?? "none yet")}
        <div className="border-t border-chalk/10 pt-2 text-center text-sm text-fog">
          Last meeting: {g.last ? g.last.text : "never met"}
        </div>
      </div>

      <p className="mt-4 text-center">
        <Link href={`/og/trailer/${g.year}/${g.week}/${encodeURIComponent(g.a.id)}`} className="text-sm font-semibold text-bulb underline hover:text-chalk">
          Share poster
        </Link>
      </p>
    </article>
  );
}
