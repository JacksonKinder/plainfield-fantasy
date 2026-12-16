import { getModel } from "@/lib/league";
import { DraftReceiptsView } from "@/components/MovesDraftReceipts";

export const metadata = { title: "Draft receipts" };

export default function DraftReceipts() {
  return <DraftReceiptsView year={getModel().current.year} />;
}
