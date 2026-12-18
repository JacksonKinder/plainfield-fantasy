import { getModel } from "@/lib/league";
import { labYear } from "@/lib/labs";
import { LabLineup } from "@/components/LabLineup";
import { PageTitle, Plain, Section, YearTabs } from "@/components/ui";

export const dynamicParams = false;
export function generateStaticParams() {
  return getModel().seasons.map((s) => ({ year: String(s.year) }));
}

export async function generateMetadata({ params }: { params: Promise<{ year: string }> }) {
  const { year } = await params;
  return { title: `${year} lineup lab` };
}

export default async function LineupLab({ params }: { params: Promise<{ year: string }> }) {
  const year = Number((await params).year);
  return (
    <>
      <PageTitle title={`${year} lineup lab`} sub="Go back in time and start a different lineup." />
      <YearTabs base="/lineup-center/lineup-lab" years={getModel().seasons.map((s) => s.year)} active={year} />
      <Plain>
        <p>
          Pick a team and a week. Each starting slot lets you choose from the players on that roster who are allowed to fill it, and a flex slot
          takes a running back, wide receiver or tight end. The score updates as you change players, and the result against that week&apos;s real
          opponent (and the median game, when the league had one) shows whether it flips. Everything uses the points players really scored.
        </p>
      </Plain>
      <Section title="Set the lineup">
        <LabLineup data={labYear(year)} />
      </Section>
    </>
  );
}
