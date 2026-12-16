import Link from "next/link";
import type { ReactNode } from "react";
import { manager } from "@/lib/league";
import { ord } from "@/lib/narrative";
import { f1, f2 } from "@/lib/format";
import type { Door, Plaque, Trophy, WallFrame } from "@/lib/museum";
import { Chip, PlayerLink } from "@/components/ui";
import { RankSpark } from "@/components/NarrativeSpark";

/** Gallery look for museum pages: spotlit frames, brass plaques, arched doors. The lamps fade on once; reduced motion skips it. */
export function MuseumStyles() {
  const css = `
.museum-frame { position: relative; overflow: hidden; border-radius: 0.5rem; background: var(--color-sideline);
  border: 1px solid rgb(243 182 58 / 0.28); box-shadow: inset 0 0 0 6px rgb(12 24 18 / 0.55), 0 12px 28px rgb(0 0 0 / 0.35); }
.museum-frame::before, .museum-door::before { content: ""; position: absolute; inset: 0; pointer-events: none;
  background: radial-gradient(ellipse 70% 55% at 50% -8%, rgb(243 182 58 / 0.24), transparent 72%);
  animation: museum-lamp 900ms ease-out backwards; animation-delay: calc(var(--i, 0) * 110ms); }
.museum-frame > *, .museum-door > * { position: relative; }
@keyframes museum-lamp { from { opacity: 0; } to { opacity: 1; } }
.museum-plaque { border-radius: 0.25rem; color: #1d1606;
  background: linear-gradient(135deg, #e0bd6a, #b8893a 55%, #d4a650);
  box-shadow: inset 0 1px 0 rgb(255 255 255 / 0.4), inset 0 -1px 0 rgb(0 0 0 / 0.3), 0 2px 5px rgb(0 0 0 / 0.45); }
.museum-plaque a:hover { text-decoration: underline; }
.museum-door { position: relative; overflow: hidden; display: flex; flex-direction: column; height: 100%;
  border-radius: 9rem 9rem 0.5rem 0.5rem / 6rem 6rem 0.5rem 0.5rem; background: var(--color-pitch);
  border: 1px solid rgb(243 182 58 / 0.3); box-shadow: inset 0 0 0 5px rgb(12 24 18 / 0.6);
  transition: transform 200ms ease, border-color 200ms ease; }
.museum-door:hover, .museum-door:focus-visible { transform: translateY(-3px); border-color: var(--color-bulb); }
.museum-floor { background: repeating-linear-gradient(90deg, rgb(236 232 218 / 0.035) 0 1px, transparent 1px 64px), var(--color-turf); }
@media (prefers-reduced-motion: reduce) {
  .museum-frame::before, .museum-door::before { animation: none; }
  .museum-door, .museum-door:hover, .museum-door:focus-visible { transition: none; transform: none; }
}
`;
  return <style>{css}</style>;
}

function MuseumPlate({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="museum-plaque mt-5 px-4 py-3">
      <h3 className="display text-2xl">{title}</h3>
      <div className="mt-1 text-[0.95rem] leading-snug">{children}</div>
    </div>
  );
}

export function MuseumTrophy({ trophy, year }: { trophy: Trophy; year: number }) {
  return (
    <article className="museum-frame p-6 sm:p-8" style={{ ["--i" as string]: 0 }}>
      <div className="flex flex-col items-center gap-6 text-center sm:flex-row sm:text-left">
        <svg viewBox="0 0 64 72" width="96" height="108" aria-hidden="true" className="shrink-0 text-bulb">
          <path d="M16 6h32v14c0 11-7 20-16 20S16 31 16 20z" fill="currentColor" />
          <path d="M16 10H6c0 10 5 16 12 17M48 10h10c0 10-5 16-12 17" fill="none" stroke="currentColor" strokeWidth="4" />
          <rect x="28" y="40" width="8" height="12" fill="currentColor" />
          <rect x="18" y="52" width="28" height="8" rx="1" fill="currentColor" />
          <rect x="14" y="60" width="36" height="8" rx="1" fill="currentColor" opacity="0.7" />
        </svg>
        <div>
          <p className="text-fog">{year} champion</p>
          <p className="display text-4xl text-bulb sm:text-5xl">{trophy.teamName}</p>
          <p className="mt-2">
            <Chip id={trophy.ownerId} /> <span className="text-fog">· {trophy.record} · {f1(trophy.pf)} points · {ord(trophy.seed)} seed</span>
          </p>
        </div>
      </div>
      <ol className="mt-6 grid gap-2 sm:grid-cols-3">
        {trophy.bye && (
          <li className="rounded-md border border-chalk/10 bg-turf/50 px-3 py-2 text-sm">
            <p className="text-fog">First round</p>
            <p className="font-semibold">Bye</p>
          </li>
        )}
        {trophy.games.map((g) => (
          <li key={g.week} className="rounded-md border border-chalk/10 bg-turf/50 px-3 py-2 text-sm">
            <p className="text-fog">
              {g.label} · week {g.week}
            </p>
            <p>
              <span className={`font-semibold ${g.won ? "text-win" : "text-loss"}`}>{g.won ? "Won" : "Lost"}</span>{" "}
              <span className="num">
                {f2(g.pts)} to {f2(g.oppPts)}
              </span>{" "}
              <span className="text-fog">vs {manager(g.oppId).name}</span>
            </p>
          </li>
        ))}
      </ol>
      <MuseumPlate title="The champion's trophy">
        <p>{trophy.caption}</p>
      </MuseumPlate>
    </article>
  );
}

export function MuseumArtifact({ plaque, i, teams, cutoff, year }: { plaque: Plaque; i: number; teams: number; cutoff: number; year: number }) {
  return (
    <article className="museum-frame flex flex-col p-5" style={{ ["--i" as string]: i }}>
      <div className="flex-1 text-center">
        <p className="display num text-5xl text-bulb">{plaque.stat}</p>
        <p className="mt-1 text-sm text-fog">{plaque.unit}</p>
        <p className="mt-3">
          <Chip id={plaque.who} />
        </p>
        {plaque.player && (
          <p className="mt-1">
            <PlayerLink pid={plaque.player.pid} name={plaque.player.name} pos={plaque.player.pos} />
          </p>
        )}
        {plaque.ranks && (
          <div className="mx-auto mt-3 max-w-[240px]">
            <RankSpark
              ranks={plaque.ranks}
              teams={teams}
              cutoff={cutoff}
              color={manager(plaque.who).color}
              label={`${manager(plaque.who).name} rank by week, ${year}`}
            />
          </div>
        )}
      </div>
      <MuseumPlate title={plaque.title}>
        <p>{plaque.caption}</p>
        {plaque.facts && (
          <ul className="mt-1 list-disc pl-5">
            {plaque.facts.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        )}
      </MuseumPlate>
    </article>
  );
}

export function MuseumWall({ wall, complete }: { wall: WallFrame[]; complete: boolean }) {
  return (
    <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {wall.map((w, i) => (
        <li key={w.ownerId} className="museum-frame flex items-center gap-4 px-4 py-3" style={{ ["--i" as string]: i }}>
          <span className={`display num w-14 shrink-0 text-center text-3xl ${w.place === 1 && complete ? "text-bulb" : ""}`}>{ord(w.place)}</span>
          <div className="min-w-0">
            <p className="truncate font-semibold">{w.teamName}</p>
            <p className="text-sm">
              <Chip id={w.ownerId} />
            </p>
            <p className="num text-sm text-fog">
              {w.record} · {f1(w.pf)} pts · {ord(w.seed)} seed{w.madePlayoffs ? " · playoffs" : ""}
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function MuseumDoor({ door, i }: { door: Door; i: number }) {
  const h = door.headline;
  return (
    <Link href={`/museum/${door.year}`} className="museum-door px-5 pt-10 pb-5 text-center" style={{ ["--i" as string]: i }}>
      <h2 className="display num text-6xl text-bulb">{door.year}</h2>
      <p className="mt-1 text-sm text-fog">{door.year} hall</p>
      <div className="mt-4">
        {door.champion ? (
          <>
            <p className="text-sm text-fog">Champion</p>
            <p className="font-semibold">{door.champion.teamName}</p>
            <p className="text-sm text-fog">{manager(door.champion.ownerId).name}</p>
          </>
        ) : (
          <>
            <p className="text-sm text-fog">Champion</p>
            <p className="font-semibold">To be decided</p>
            <p className="mt-2 inline-block rounded border border-dashed border-bulb/70 px-2 py-0.5 text-xs font-semibold text-bulb">Still being curated</p>
          </>
        )}
      </div>
      {h && (
        <div className="mt-auto pt-5">
          <div className="museum-plaque px-3 py-2 text-left text-sm">
            <p className="font-semibold">Headline: {h.title.replace(/^The /, "the ")}</p>
            <p>{h.short}</p>
            <p className="num text-xs">
              {door.rank === 1 ? "Best" : ord(door.rank)} of {door.halls} halls
            </p>
          </div>
        </div>
      )}
    </Link>
  );
}
