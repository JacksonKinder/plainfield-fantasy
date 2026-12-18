import { luck_and_skill_hub as hub } from "../../../_hub/hubs";
import { yearMeta, yearParams, YearPage } from "../../../_hub/routes";

export const dynamicParams = false;
export const generateStaticParams = () => yearParams(hub);
export const generateMetadata = (p: { params: Promise<{ tab: string; year: string }> }) => yearMeta(hub, p);

export default async function Page(p: { params: Promise<{ tab: string; year: string }> }) {
  return YearPage(hub, p);
}
