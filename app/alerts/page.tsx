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
          Two more types use Sleeper&apos;s live points. <strong>Big plays</strong> tells you when a starter on any team adds 12 or more points
          in one update, which is usually a long touchdown. <strong>Points scored by your players</strong> sends your starters&apos; new points
          about once a minute while games are on, so it is off until you switch it on. Sleeper gives points, not plays, so these alerts say how
          many points were added, not what happened. <strong>Injury updates</strong> are checked once a day.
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
