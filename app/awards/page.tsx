import { redirect } from "next/navigation";
import { getModel } from "@/lib/league";

export default function AwardsIndex() {
  redirect(`/awards/${getModel().current.year}`);
}
