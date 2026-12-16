import Link from "next/link";
import { getModel, season } from "@/lib/league";
import { yearbook } from "@/lib/stories";
import { ceremonyItems } from "@/lib/awards";
import { PageTitle, Plain } from "@/components/ui";
import { AwardsCeremony } from "@/components/AwardsCeremony";

export const dynamicParams = false;
export function generateStaticParams() {
  return getModel().seasons.map((s) => ({ year: String(s.year) }));
}

export async function generateMetadata({ params }: { params: Promise<{ year: string }> }) {
  const { year } = await params;
  return { title: `${year} awards ceremony` };
}

export default async function Ceremony({ params }: { params: Promise<{ year: string }> }) {
  const year = Number((await params).year);
  const items = ceremonyItems(year, yearbook(year).awards);
  const done = season(year).complete;
  return (
    <>
      <PageTitle title={`${year} awards ceremony`} sub="One envelope at a time. Made for the big screen." />
      <p className="mt-2 text-fog">
        {done ? "" : "The season is still going, so these are the winners so far. "}
        <Link href={`/awards/${year}`} className="underline hover:text-bulb">Back to the weekly awards</Link>
      </p>
      <Plain>
        <p>
          The season&apos;s awards, revealed one envelope at a time for a TV or projector. The season awards come from the yearbook, and the rest go
          to whoever won each weekly award most often. Use the button or the arrow keys to move on.
        </p>
      </Plain>
      <AwardsCeremony items={items} year={year} />
    </>
  );
}
