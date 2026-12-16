import Link from "next/link";
import { getModel } from "@/lib/league";
import { siteGroups } from "@/lib/sitemap";
import { Plain, PageTitle, Section } from "@/components/ui";

export const metadata = { title: "Explore" };

export default function Explore() {
  const groups = siteGroups(getModel().current.year);
  const total = groups.reduce((n, g) => n + g.links.length, 0);
  return (
    <>
      <PageTitle title="Explore" sub={`All ${total} corners of the site, in one place.`} />
      <Plain>
        <p>
          Everything here is built from the league&apos;s real Sleeper data. History tells the story so far, analytics digs into why things
          happened, the tools let you play with what-ifs, and the fun section has the cards, awards and keepsakes.
        </p>
      </Plain>
      {groups.map((g) => (
        <Section key={g.title} title={g.title}>
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {g.links.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="block h-full rounded-md border border-chalk/10 bg-pitch/60 p-4 hover:border-bulb/60">
                  <p className="font-semibold text-bulb">{l.label}</p>
                  <p className="mt-1 text-sm text-fog">{l.blurb}</p>
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      ))}
    </>
  );
}
