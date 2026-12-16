import { redirect } from "next/navigation";
import { defaultYear } from "@/lib/keepsake";

export default function KeepsakeIndex() {
  redirect(`/keepsake/${defaultYear()}`);
}
