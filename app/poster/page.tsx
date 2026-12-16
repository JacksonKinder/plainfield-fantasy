import { redirect } from "next/navigation";
import { defaultYear } from "@/lib/keepsake";

export default function PosterIndex() {
  redirect(`/poster/${defaultYear()}`);
}
