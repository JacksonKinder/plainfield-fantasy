import { getModel } from "@/lib/league";
import { siteGroups } from "@/lib/sitemap";
import { PageTitle } from "@/components/ui";
import { SectionIndex } from "@/components/SectionIndex";

export const metadata = { title: "Analytics" };

export default function Analytics() {
  const g = siteGroups(getModel().current.year).find((x) => x.key === "analytics")!;
  return (
    <>
      <PageTitle title="Analytics" sub={`${g.blurb} New here? Start with the first row.`} />
      <SectionIndex group={g} />
      <p className="mt-10 text-sm text-fog">
        Every number uses the league&apos;s own full PPR scoring from Sleeper. NFL data from{" "}
        <a className="text-bulb underline" href="https://github.com/nflverse">nflverse</a>, draft ADP from{" "}
        <a className="text-bulb underline" href="https://fantasyfootballcalculator.com">Fantasy Football Calculator</a> (PPR, 12 teams).
      </p>
    </>
  );
}
