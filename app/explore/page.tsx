import { getModel } from "@/lib/league";
import { siteGroups } from "@/lib/sitemap";
import { PageTitle } from "@/components/ui";
import { SectionIndex } from "@/components/SectionIndex";

export const metadata = { title: "Every page" };

export default function Explore() {
  const groups = siteGroups(getModel().current.year);
  const total = groups.reduce((n, g) => n + g.links.length, 0);
  return (
    <>
      <PageTitle title="Every page" sub={`All ${total} pages, in the same five sections as the top menu.`} />
      {groups.map((g) => (
        <section key={g.key} id={g.key} className="mt-14 scroll-mt-24">
          <h2 className="display text-4xl">{g.title}</h2>
          <p className="mt-1 text-fog">{g.blurb}</p>
          <SectionIndex group={g} />
        </section>
      ))}
    </>
  );
}
