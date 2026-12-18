import { getModel } from "@/lib/league";
import { DraftReceiptsView } from "@/components/MovesDraftReceipts";

export const metadata = { title: "Draft receipts" };
export const dynamicParams = false;
export function generateStaticParams() {
  return getModel().seasons.map((s) => ({ year: String(s.year) }));
}

export default async function DraftReceiptsYear({ params }: { params: Promise<{ year: string }> }) {
  const { year } = await params;
  return <DraftReceiptsView year={Number(year)} />;
}
