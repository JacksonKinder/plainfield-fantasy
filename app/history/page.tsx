import { getModel } from "@/lib/league";
import { siteGroups } from "@/lib/sitemap";
import { PageTitle } from "@/components/ui";
import { SectionIndex } from "@/components/SectionIndex";

export const metadata = { title: "History" };

export default function History() {
  const g = siteGroups(getModel().current.year).find((x) => x.key === "history")!;
  return (
    <>
      <PageTitle title="History" sub={g.blurb} />
      <SectionIndex group={g} />
    </>
  );
}
