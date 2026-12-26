import Link from "next/link";
import type { SiteGroup, SiteLink } from "@/lib/sitemap";

/** Pages as rows in one panel: the name, then what it answers. The whole row opens the page. */
export function LinkList({ links }: { links: SiteLink[] }) {
  return (
    <ul className="grid overflow-hidden rounded-md border border-chalk/10 bg-pitch/60 sm:grid-cols-2 lg:grid-cols-3">
      {links.map((l) => (
        <li key={l.href} className="-mb-px -mr-px border-b border-r border-chalk/10">
          <Link href={l.href} className="block h-full px-4 py-3 transition-colors hover:bg-chalk/10">
            <p className="font-semibold text-chalk">{l.label}</p>
            <p className="text-sm text-fog">{l.blurb}</p>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** A section's pages, grouped under small headings. */
export function SectionIndex({ group, headings = true }: { group: SiteGroup; headings?: boolean }) {
  return (
    <div className="mt-6 space-y-8">
      {group.sections.map((s) => (
        <section key={s.title}>
          {headings && group.sections.length > 1 && <h2 className="mb-2 text-lg font-semibold">{s.title}</h2>}
          <LinkList links={s.links} />
        </section>
      ))}
    </div>
  );
}
