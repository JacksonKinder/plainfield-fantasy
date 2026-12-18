import { league_history_hub as hub } from "../_hub/hubs";
import { HubIndex } from "../_hub/routes";

export const metadata = { title: hub.title };

export default function Page() {
  return <HubIndex hub={hub} />;
}
