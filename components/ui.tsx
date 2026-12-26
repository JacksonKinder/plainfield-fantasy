import Link from "next/link";
import type { ReactNode } from "react";
import { getModel, manager } from "@/lib/league";
import { GlideNav } from "@/components/Glide";
import { SwipeNav } from "@/components/SwipeNav";

/** How a page or stat works, folded into one line so the page leads with the numbers. Tap to open. */
export function Plain({ title = "How this works", open = false, children }: { title?: string; open?: boolean; children: ReactNode }) {
  return (
    <details open={open} className="group my-2 text-[0.95rem] leading-relaxed text-chalk/90">
      <summary className="inline-flex min-h-8 cursor-pointer list-none items-center gap-1.5 text-sm font-semibold text-fog hover:text-chalk pointer-coarse:min-h-11 [&::-webkit-details-marker]:hidden">
        <span aria-hidden="true" className="inline-block transition-transform group-open:rotate-90">&#9656;</span>
        {title === "In plain English" ? "How this works" : title}
      </summary>
      <div className="max-w-[72ch] space-y-2 rounded-md bg-pitch/60 px-4 py-3">{children}</div>
    </details>
  );
}

/** The bottom line of an analysis, in two or three plain sentences built from the real numbers. Goes after the data. */
export function Takeaway({ points }: { points: ReactNode[] }) {
  const shown = points.filter(Boolean);
  if (!shown.length) return null;
  return (
    <aside aria-label="What this means" className="mt-12 rounded-lg border border-chalk/10 bg-pitch p-5">
      <p className="display text-3xl">What this means</p>
      <ul className="mt-3 max-w-[70ch] list-disc space-y-2 pl-5 text-[1.05rem] leading-snug marker:text-bulb">
        {shown.map((p, i) => (
          <li key={i}>{p}</li>
        ))}
      </ul>
    </aside>
  );
}

export function PageTitle({ title, sub }: { title: string; sub?: string }) {
  return (
    <header className="pt-10 pb-2">
      <h1 className="display text-5xl sm:text-6xl">{title}</h1>
      {sub && <p className="mt-3 max-w-[60ch] text-lg text-fog">{sub}</p>}
    </header>
  );
}

export function Section({ title, children, note }: { title: string; children: ReactNode; note?: ReactNode }) {
  return (
    <section className="mt-12">
      <h2 className="display text-3xl">{title}</h2>
      {note}
      <div className="mt-4">{children}</div>
    </section>
  );
}

/** The manager who won the most recent completed season: their name shimmers gold everywhere a Chip shows it. */
function reigningChampion(): string | null {
  return getModel().seasons.filter((s) => s.complete).at(-1)?.champion ?? null;
}

/** A manager's picture, or their initials when they have none. */
export function Avatar({ id, size = 40 }: { id: string; size?: number }) {
  const m = manager(id);
  const box = { width: size, height: size };
  return m.avatar ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={`https://sleepercdn.com/avatars/thumbs/${m.avatar}`} alt="" {...box} className="shrink-0 rounded-full object-cover" style={{ ...box, boxShadow: `0 0 0 2px ${m.color}` }} />
  ) : (
    <span className="grid shrink-0 place-items-center rounded-full font-bold text-turf" style={{ ...box, background: m.color, fontSize: size / 2.6 }}>
      {m.name.slice(0, 2).toUpperCase()}
    </span>
  );
}

export function Chip({ id, link = true }: { id: string; link?: boolean }) {
  const m = manager(id);
  const inner = (
    <span className="ml-0.5 inline-flex items-center gap-2 align-middle">
      {m.avatar ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={`https://sleepercdn.com/avatars/thumbs/${m.avatar}`}
          alt=""
          loading="lazy"
          decoding="async"
          width={22}
          height={22}
          className="h-[22px] w-[22px] max-w-none rounded-full object-cover"
          style={{ boxShadow: `0 0 0 2px ${m.color}` }}
        />
      ) : (
        <span
          className="grid h-[22px] w-[22px] place-items-center rounded-full text-[0.65rem] font-bold text-turf"
          style={{ background: m.color }}
        >
          {m.name.slice(0, 2).toUpperCase()}
        </span>
      )}
      <span className={reigningChampion() === id ? "champ-name" : undefined}>{m.name}</span>
    </span>
  );
  return link ? (
    <Link href={`/teams/${encodeURIComponent(id)}`} className="hover:text-bulb pointer-coarse:inline-block pointer-coarse:py-2 pointer-coarse:align-middle">
      {inner}
    </Link>
  ) : (
    inner
  );
}

export function YearTabs({ base, years, active }: { base: string; years: number[]; active: number }) {
  const sorted = [...years].sort((a, b) => a - b);
  const at = sorted.indexOf(active);
  const hrefOf = (k: number) => (sorted[k] != null ? `${base}/${sorted[k]}` : null);
  return (
    <GlideNav name={`years-${base}`} aria-label="Season" className="picks mt-6">
      <SwipeNav prev={hrefOf(at - 1)} next={hrefOf(at + 1)} priority={2} />
      {years.map((y) => (
        <Link
          key={y}
          href={`${base}/${y}`}
          aria-current={y === active ? "page" : undefined}
          className="pick"
        >
          {y}
        </Link>
      ))}
    </GlideNav>
  );
}

export function Scroll({ children }: { children: ReactNode }) {
  return <div className="overflow-x-auto rounded-md border border-chalk/10 bg-pitch/60">{children}</div>;
}

export function PlayerLink({ pid, name, pos }: { pid: string; name: string; pos?: string }) {
  return (
    <Link href={`/players/${pid}`} className="font-semibold hover:text-bulb">
      {name} {pos && <span className="font-normal text-fog">{pos}</span>}
    </Link>
  );
}

/** A light-weight manager name (no avatar) for long lists. */
export function NameLink({ id }: { id: string }) {
  const m = manager(id);
  return (
    <Link href={`/teams/${encodeURIComponent(id)}`} className="font-semibold hover:underline" style={{ color: m.color }}>
      {m.name}
    </Link>
  );
}
