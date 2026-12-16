import Link from "next/link";
import { manager } from "@/lib/league";
import { f2 } from "@/lib/format";
import type { StadiumBanner } from "@/lib/stadium";

/** The ceiling: a championship banner per finished season, open spots for seasons still being played, and a string of runner-up pennants. */
export function StadiumRafters({ banners, open }: { banners: StadiumBanner[]; open: number[] }) {
  const pennants = banners.filter((b) => b.runnerUp);
  return (
    <div className="st-truss relative overflow-hidden rounded-xl border border-chalk/10 bg-turf px-3 pb-8 pt-2 shadow-[inset_0_-50px_60px_-40px_rgb(0_0_0/0.7)] sm:px-6">
      <ol className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-5">
        {banners.map((b, i) => (
          <li key={b.year} className="relative">
            <StadiumBannerCloth b={b} i={i} />
          </li>
        ))}
        {open.map((y) => (
          <li key={y}>
            <StadiumOpenSpot year={y} />
          </li>
        ))}
      </ol>

      {pennants.length > 0 && (
        <div className="mt-10">
          <h3 className="text-sm font-semibold uppercase tracking-[0.18em] text-fog">Runner-up pennants</h3>
          <div aria-hidden className="mt-3 h-px bg-chalk/25" />
          <ol className="flex flex-wrap gap-x-5 gap-y-4">
            {pennants.map((b, i) => (
              <li key={b.year}>
                <StadiumPennant year={b.year} id={b.runnerUp!.id} i={i + banners.length} />
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}

function StadiumHanger() {
  return (
    <div aria-hidden className="flex flex-col items-center">
      <div className="flex w-3/4 justify-between">
        <span className="h-5 w-px bg-chalk/30" />
        <span className="h-5 w-px bg-chalk/30" />
      </div>
      <div className="h-1.5 w-full rounded-full bg-linear-to-b from-chalk/50 to-chalk/15 shadow-[0_2px_4px_rgb(0_0_0/0.6)]" />
    </div>
  );
}

function StadiumBannerCloth({ b, i }: { b: StadiumBanner; i: number }) {
  return (
    <article aria-labelledby={`banner-${b.year}`} className="relative">
      <div aria-hidden className="pointer-events-none absolute -inset-x-6 -top-2 h-4/5 bg-[radial-gradient(ellipse_at_top,rgb(243_182_58/0.18),transparent_70%)]" />
      <StadiumHanger />
      <div className="st-sway relative px-[3%]" style={{ ["--i" as string]: i }}>
        <div className="relative drop-shadow-[0_18px_16px_rgb(0_0_0/0.6)]">
          <div aria-hidden className="st-banner absolute inset-0 bg-bulb" />
          <div aria-hidden className="st-banner absolute inset-[3px] bg-linear-to-b from-sideline to-pitch" />
          <div className="relative flex min-h-[21rem] flex-col items-center px-4 pb-14 pt-5 text-center">
            <p className="text-[0.7rem] font-semibold uppercase tracking-[0.2em] text-bulb">League champion</p>
            <h3 id={`banner-${b.year}`} className="mt-2">
              <span className="display num block text-5xl text-bulb sm:text-6xl">{b.year}</span>
              <Link href={`/teams/${encodeURIComponent(b.championId)}`} className="display mt-3 block break-words text-2xl hover:text-bulb">
                {manager(b.championId).name}
              </Link>
            </h3>
            <p className="mt-1 break-words text-sm italic text-chalk/80">{b.teamName}</p>
            <div aria-hidden className="my-4 h-px w-10 bg-bulb/60" />
            <dl className="space-y-3 text-sm">
              <div>
                <dt className="text-[0.7rem] uppercase tracking-wider text-fog">Regular season</dt>
                <dd className="num font-semibold">{b.record}</dd>
              </div>
              {b.score && (
                <div>
                  <dt className="text-[0.7rem] uppercase tracking-wider text-fog">Title game</dt>
                  <dd className="num font-semibold">
                    {f2(b.score.champion)} to {f2(b.score.runnerUp)}
                  </dd>
                  {b.runnerUp && <dd className="break-words text-xs text-fog">over {b.runnerUp.teamName}</dd>}
                </div>
              )}
            </dl>
          </div>
        </div>
      </div>
    </article>
  );
}

function StadiumOpenSpot({ year }: { year: number }) {
  return (
    <article aria-labelledby={`banner-${year}`}>
      <StadiumHanger />
      <div className="mx-[3%] flex min-h-[21rem] flex-col items-center justify-center rounded-sm border-2 border-dashed border-chalk/25 bg-black/15 px-3 py-8 text-center">
        <h3 id={`banner-${year}`}>
          <span className="display num block text-5xl text-chalk/40 sm:text-6xl">{year}</span>
          <span className="display mt-3 block text-2xl text-fog">To be raised</span>
        </h3>
        <p className="mt-3 text-sm text-fog">The playoffs are still going. This season&apos;s champion gets this spot.</p>
      </div>
    </article>
  );
}

function StadiumPennant({ year, id, i }: { year: number; id: string; i: number }) {
  return (
    <div className="flex flex-col items-start">
      <span aria-hidden className="ml-2 h-3 w-px bg-chalk/30" />
      <div className="st-sway drop-shadow-[0_8px_8px_rgb(0_0_0/0.55)]" style={{ ["--i" as string]: i }}>
        <div className="flex h-16 w-60">
          <span aria-hidden className="w-2.5 rounded-l-sm bg-fog" />
          <div className="relative flex-1">
            <div aria-hidden className="st-pennant absolute inset-0 bg-linear-to-r from-sideline to-pitch" />
            <div className="relative flex h-full flex-col justify-center py-2 pl-3 pr-[44%]">
              <p className="num text-[0.7rem] font-semibold uppercase tracking-wider text-fog">{year} runner-up</p>
              <Link href={`/teams/${encodeURIComponent(id)}`} className="truncate text-sm font-semibold hover:text-bulb">
                {manager(id).name}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
