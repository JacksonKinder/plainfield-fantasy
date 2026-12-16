import Link from "next/link";
import { f1, f2, pct } from "@/lib/format";
import type { StadiumLocker as Locker } from "@/lib/stadium";

function StadiumTrophy() {
  return (
    <svg aria-hidden viewBox="0 0 24 28" className="h-8 w-7 drop-shadow-[0_0_6px_rgb(243_182_58/0.45)]">
      <path d="M6 2h12v6a6 6 0 0 1-12 0V2Z" fill="var(--color-bulb)" />
      <path d="M6 4H2.5v2.5A4 4 0 0 0 6 10.4M18 4h3.5v2.5a4 4 0 0 1-3.5 3.9" fill="none" stroke="var(--color-bulb)" strokeWidth="1.6" />
      <path d="M10.5 14h3v5h-3z" fill="var(--color-bulb)" />
      <path d="M7 20h10l1 4H6l1-4Z" fill="var(--color-bulb)" />
      <path d="M8.5 3.5v4" stroke="rgb(255 255 255 / 0.45)" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

const list = (ys: number[]) => (ys.length ? ys.join(", ") : "none");

/** One manager's locker: nameplate, jersey, trophy shelf and the headline career numbers, with more inside. */
export function StadiumLocker({ l }: { l: Locker }) {
  const head = `locker-${l.id}`;
  return (
    <article
      aria-labelledby={head}
      className="relative flex h-full flex-col rounded-md border border-chalk/15 bg-linear-to-b from-sideline to-pitch p-3 shadow-[inset_0_1px_0_rgb(236_232_218/0.1),inset_0_-16px_28px_rgb(0_0_0/0.35),0_12px_24px_rgb(0_0_0/0.45)]"
    >
      <div aria-hidden className="st-vents mx-auto h-6 w-1/2 rounded-sm" />

      <div
        className="mt-3 rounded-sm px-3 py-2 text-turf shadow-[inset_0_1px_0_rgb(255_255_255/0.35),inset_0_-2px_0_rgb(0_0_0/0.2),0_2px_4px_rgb(0_0_0/0.5)]"
        style={{ background: l.color }}
      >
        <div className="flex items-baseline justify-between gap-2">
          <h4 id={head} className="display min-w-0 truncate text-2xl">
            {l.name}
          </h4>
          {!l.active && <span className="shrink-0 rounded-sm bg-turf/85 px-1.5 py-0.5 text-[0.65rem] font-bold uppercase tracking-wider text-chalk">Alumni</span>}
        </div>
        <p className="truncate text-xs font-semibold">{l.teamName}</p>
      </div>

      <div className="mt-3 rounded-sm bg-black/20 px-2 pt-1 shadow-[inset_0_6px_10px_rgb(0_0_0/0.35)]">
        <p className="text-[0.65rem] font-semibold uppercase tracking-wider text-fog">Top shelf: {l.titleYears.length === 1 ? "1 title" : `${l.titleYears.length} titles`}</p>
        {l.titleYears.length ? (
          <ul className="flex min-h-12 flex-wrap items-end gap-3 pb-1">
            {l.titleYears.map((y) => (
              <li key={y} className="flex flex-col items-center">
                <StadiumTrophy />
                <span className="num text-[0.7rem] font-semibold text-bulb">{y}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="flex min-h-12 items-end pb-2 text-xs text-fog">{l.active ? "Empty, for now" : "Empty"}</p>
        )}
        <div aria-hidden className="-mx-2 h-1.5 rounded-b-sm bg-linear-to-b from-chalk/30 to-chalk/10" />
      </div>

      <div className="mt-4 flex gap-3">
        <div className="shrink-0 drop-shadow-[0_6px_6px_rgb(0_0_0/0.5)]">
          <div className="st-jersey grid h-20 w-20 place-items-center pt-3 text-turf" style={{ background: l.color }}>
            <p className="display num text-3xl">
              <span className="sr-only">Jersey number </span>
              {l.jersey}
            </p>
          </div>
        </div>
        <dl className="min-w-0 space-y-1.5 text-sm">
          <div>
            <dt className="text-[0.7rem] uppercase tracking-wider text-fog">Career record</dt>
            <dd className="num font-semibold">
              {l.record} <span className="font-normal text-fog">({pct(l.winPct)})</span>
            </dd>
          </div>
          <div>
            <dt className="text-[0.7rem] uppercase tracking-wider text-fog">Best season</dt>
            <dd className="num font-semibold">
              {l.best.season}: {l.best.record} <span className="font-normal text-fog">({f1(l.best.pf)} pts)</span>
            </dd>
          </div>
        </dl>
      </div>

      <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1.5 text-sm">
        <div className="min-w-0">
          <dt className="text-[0.7rem] uppercase tracking-wider text-fog">Signature player</dt>
          <dd className="break-words font-semibold">
            {l.signature ? (
              <>
                {l.signature.name} <span className="font-normal text-fog">{l.signature.pos}</span>
              </>
            ) : (
              "No data"
            )}
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="text-[0.7rem] uppercase tracking-wider text-fog">Archetype</dt>
          <dd className="break-words font-semibold">{l.archetype}</dd>
        </div>
      </dl>

      <div className="mt-auto pt-4">
        <details className="border-t border-chalk/10 pt-2">
          <summary className="cursor-pointer rounded-sm py-1 text-sm font-semibold text-bulb hover:underline">
            Look inside<span className="sr-only"> {l.name}&apos;s locker</span>
          </summary>
          <dl className="mt-2 space-y-1.5 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="text-fog">Jersey number</dt>
              <dd className="num text-right">
                {l.jersey} (roster spot in {l.firstSeason})
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-fog">Seasons</dt>
              <dd className="num text-right">{l.years.join(", ")}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-fog">Playoff trips</dt>
              <dd className="num text-right">
                {l.playoffs} of {l.years.length}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-fog">Titles</dt>
              <dd className="num text-right">{list(l.titleYears)}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-fog">Runner-up</dt>
              <dd className="num text-right">{list(l.runnerUpYears)}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-fog">Career points</dt>
              <dd className="num text-right">{f1(l.pf)}</dd>
            </div>
            {l.bestWeek && (
              <div className="flex justify-between gap-3">
                <dt className="text-fog">Best week</dt>
                <dd className="num text-right">
                  {f2(l.bestWeek.points)} ({l.bestWeek.season} week {l.bestWeek.week})
                </dd>
              </div>
            )}
            {l.signature && (
              <div className="flex justify-between gap-3">
                <dt className="text-fog">{l.signature.name}</dt>
                <dd className="num text-right">
                  {f1(l.signature.pts)} pts in {l.signature.weeks} starts
                </dd>
              </div>
            )}
            {!l.active && (
              <div className="flex justify-between gap-3">
                <dt className="text-fog">Last season</dt>
                <dd className="num text-right">{l.years[l.years.length - 1]}</dd>
              </div>
            )}
          </dl>
          <Link href={`/teams/${encodeURIComponent(l.id)}`} className="mt-3 inline-block text-sm font-semibold hover:text-bulb">
            Full team page <span aria-hidden>→</span>
          </Link>
        </details>
      </div>
    </article>
  );
}
