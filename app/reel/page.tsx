import { redirect } from "next/navigation";
import { defaultYear } from "@/lib/keepsake";

export default function ReelIndex() {
  redirect(`/reel/${defaultYear()}`);
}
