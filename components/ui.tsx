import Link from "next/link";
import type { ReactNode } from "react";
import { getModel, manager } from "@/lib/league";
import { SwipeNav } from "@/components/SwipeNav";

/** How a page or stat works, folded into one line so the page leads with the numbers. Tap to open. */
export function Plain({ title = "How this works", open = false, children }: { title?: string; open?: boolean; children: ReactNode }) {
  return (
    <details open={open} className="plain group my-4 rounded-md border border-chalk/10 bg-pitch/60 text-[0.95rem] leading-relaxed text-chalk/90">
      <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-2 font-semibold text-bulb pointer-coarse:py-3 [&::-webkit-details-marker]:hidden">
        <span aria-hidden="true" className="inline-block transition-transform group-open:rotate-90">&#9656;</span>
        {title === "In plain English" ? "How this works" : title}
      </summary>
      <div className="max-w-[68ch] space-y-2 px-4 pb-3">{children}</div>
    </details>
  );
}

/** The bottom line of an analysis, in two or three plain sentences built from the real numbers. Goes after the data. */
export function Takeaway({ points }: { points: ReactNode[] }) {
  const shown = points.filter(Boolean);
  if (!shown.length) return null;
  return (
    <aside aria-label="What this means" className="mt-12 rounded-lg border-2 border-bulb/70 bg-pitch p-5 shadow-[0_0_40px_-20px_rgb(243_182_58/0.5)]">
      <p className="display text-3xl text-bulb">What this means</p>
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

export function Chip({ id, link = true }: { id: string; link?: boolean }) {
  const m = manager(id);
  const inner = (
    <span className="inline-flex items-center gap-2">
      {m.avatar ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={`https://sleepercdn.com/avatars/thumbs/${m.avatar}`}
          alt=""
          loading="lazy"
          decoding="async"
          width={22}
          height={22}
          className="h-[22px] w-[22px] rounded-full object-cover"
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
    <Link href={`/teams/${encodeURIComponent(id)}`} className="hover:text-bulb pointer-coarse:inline-block pointer-coarse:py-2">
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
    <nav aria-label="Season" className="mt-6 flex flex-wrap gap-2">
      <SwipeNav prev={hrefOf(at - 1)} next={hrefOf(at + 1)} priority={2} />
      {years.map((y) => (
        <Link
          key={y}
          href={`${base}/${y}`}
          aria-current={y === active ? "page" : undefined}
          className={`num rounded-full border px-4 py-1.5 text-sm font-semibold pointer-coarse:py-2.5 ${
            y === active ? "border-bulb bg-bulb text-turf" : "border-chalk/20 text-fog hover:border-chalk/60 hover:text-chalk"
          }`}
        >
          {y}
        </Link>
      ))}
    </nav>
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
