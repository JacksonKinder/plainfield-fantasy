import { luck_and_skill_hub as hub } from "../../_hub/hubs";
import { tabMeta, tabParams, TabPage } from "../../_hub/routes";

export const dynamicParams = false;
export const generateStaticParams = () => tabParams(hub);
export const generateMetadata = (p: { params: Promise<{ tab: string }> }) => tabMeta(hub, p);

export default async function Page(p: { params: Promise<{ tab: string }> }) {
  return TabPage(hub, p);
}
