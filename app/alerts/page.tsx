import { Plain, PageTitle } from "@/components/ui";
import { AlertsPanel } from "@/components/AlertsPanel";
import { getModel } from "@/lib/league";

export const metadata = { title: "Alerts" };

export default function Alerts() {
  const teams = Object.values(getModel().managers)
    .filter((m) => m.active)
    .map((m) => ({ id: m.id, name: m.name }));
  return (
    <>
      <PageTitle title="Alerts" sub="League news on your phone or computer, as it happens." />
      <Plain>
        <p>
          Turn on alerts and the site sends a notification when something happens in the league: a week goes final, a game is close at the
          end, a trade or waiver claim goes through, a team clinches or is knocked out, a record falls, or the recap is ready. If you picked
          your team, you also get your own result and a reminder when your lineup has an empty spot or a starter who is out.
        </p>
        <p>
          The site checks Sleeper about once a minute, so alerts arrive within a minute or two. Alerts are set per device: turn them on on
          each phone or computer you want them on. On an iPhone, the site has to be added to your Home Screen first.
        </p>
        <p>
          What is saved: the address your browser gives for notifications, your team pick and these settings. No name, email or password.
          Turning alerts off deletes it.
        </p>
      </Plain>
      <AlertsPanel teams={teams} />
    </>
  );
}
