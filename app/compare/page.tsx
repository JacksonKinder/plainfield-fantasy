import { getModel } from "@/lib/league";
import { ComparePicker } from "@/components/ComparePicker";
import { Plain, PageTitle } from "@/components/ui";

export const metadata = { title: "Compare managers" };

export default function Compare() {
  const m = getModel();
  const order = Object.keys(m.managers);
  const managers = order.map((id) => ({ id, name: m.managers[id].name }));
  return (
    <>
      <PageTitle title="Compare managers" sub="Pick two and see everything between them." />
      <Plain>
        <p>Choose any two managers and press Compare. You will land on their head-to-head page with the full series, the closest game, and a side-by-side of their careers.</p>
      </Plain>
      <ComparePicker managers={managers} order={order} />
    </>
  );
}
