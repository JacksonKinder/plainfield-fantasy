import { Plain, PageTitle } from "@/components/ui";
import { AlertsPanel } from "@/components/AlertsPanel";
import { getModel } from "@/lib/league";
import { watchPlayers } from "@/lib/watch-players";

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
          More types use Sleeper&apos;s live points. <strong>Big plays</strong> tells you when a starter on any team adds a touchdown-sized jump
          in one update (10 points for most players, 12 for a quarterback, 8 for a defense, 6 for a kicker). <strong>Points scored by your players</strong> sends your starters&apos; new points while
          games are on, in one batch every few minutes so your phone is not buzzing every play. <strong>Watch list</strong> does the same for
          any players you pick, on any team in the league, bench players and rivals&apos; players included. Sleeper gives points, not plays, so these
          alerts say how many points were added, not what happened. <strong>Injury updates</strong> are checked once a day. In your own matchup you can also get <strong>lead changes and win chances</strong> (the win chance is a rough guess from the score and who still has games, not a projection) and <strong>your opponent&apos;s touchdowns</strong>.
        </p>
        <p>
          The site checks Sleeper about once a minute, so alerts arrive within a minute or two. For other teams you can keep it to the big stuff (trades, finals, playoff spots, records, big plays) or get everything. Quiet hours can end with a one-alert summary of what you missed, and you can mute a device for 24 hours with one tap. Alerts are set per device: turn them on on
          each phone or computer you want them on. On an iPhone, the site has to be added to your Home Screen first.
        </p>
        <p>
          What is saved: the address your browser gives for notifications, your team pick and these settings. No name, email or password.
          Turning alerts off deletes it.
        </p>
      </Plain>
      <AlertsPanel teams={teams} players={watchPlayers()} />
    </>
  );
}
