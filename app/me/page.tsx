import { Plain, PageTitle } from "@/components/ui";
import { MyTeamView } from "@/components/MyTeamView";
import { teamCards } from "@/lib/feed";

export const metadata = { title: "My team" };

export default function MyTeam() {
  return (
    <>
      <PageTitle title="My team" sub="Your matchup, injuries and moves in one place." />
      <Plain>
        <p>
          Pick your team once and the site remembers it on this phone or computer. Your name gets an orange highlight on every page, and this page
          shows your matchup, your injuries and your latest moves.
        </p>
        <p>
          This is not a login. There is no password and nothing private is behind it. The choice is saved only in this browser, so you can change
          it any time, and it does not follow you to another device.
        </p>
      </Plain>
      <MyTeamView cards={teamCards()} />
    </>
  );
}
