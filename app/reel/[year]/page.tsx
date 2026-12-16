import { getModel } from "@/lib/league";
import { reelSlides } from "@/lib/keepsake";
import { KeepsakeReel } from "@/components/KeepsakeReel";

export const dynamicParams = false;
export function generateStaticParams() {
  return getModel().seasons.map((s) => ({ year: String(s.year) }));
}

export async function generateMetadata({ params }: { params: Promise<{ year: string }> }) {
  const { year } = await params;
  return { title: `${year} year in review` };
}

export default async function Reel({ params }: { params: Promise<{ year: string }> }) {
  const year = Number((await params).year);
  return <KeepsakeReel year={year} slides={reelSlides(year)} exitHref={`/yearbook/${year}`} />;
}
