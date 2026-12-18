import Link from "next/link";
import type { SiteGroup } from "@/lib/sitemap";

/** A section's pages as short, scannable cards, grouped under small headings. */
export function SectionIndex({ group, headings = true }: { group: SiteGroup; headings?: boolean }) {
  return (
    <div className="mt-8 space-y-10">
      {group.sections.map((s) => (
        <section key={s.title}>
          {headings && <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-bulb">{s.title}</h2>}
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {s.links.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="block h-full rounded-md border border-chalk/10 bg-pitch/70 px-4 py-3 transition-colors hover:border-bulb/60 hover:bg-sideline pointer-coarse:py-4">
                  <p className="font-semibold text-chalk">{l.label}</p>
                  <p className="mt-0.5 text-sm text-fog">{l.blurb}</p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
