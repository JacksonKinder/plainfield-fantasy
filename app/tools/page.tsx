import { getModel } from "@/lib/league";
import { siteGroups } from "@/lib/sitemap";
import { PageTitle } from "@/components/ui";
import { SectionIndex } from "@/components/SectionIndex";

export const metadata = { title: "Tools" };

export default function Tools() {
  const g = siteGroups(getModel().current.year).find((x) => x.key === "tools")!;
  return (
    <>
      <PageTitle title="Tools" sub={g.blurb} />
      <SectionIndex group={g} />
    </>
  );
}
