import { Plain, PageTitle } from "@/components/ui";
import { BigPlayReplays } from "@/components/BigPlayReplays";
import { bigPlays, hasBigPlays } from "@/lib/bigplays";

export const metadata = { title: "Big play replays" };

export default function BigPlaysPage() {
  const have = hasBigPlays();
  const d = have ? bigPlays() : null;
  return (
    <>
      <PageTitle title="Big play replays" sub="The longest plays, replayed as dots on a field." />
      <Plain>
        <p>
          Pick a play and watch it run. Orange dots are the offense, blue dots are the defense, and the ball carrier leaves a trail. Under each replay is who in our league
          started that player that week, who they were playing, and about how many fantasy points the play was worth in our scoring.
        </p>
        <p>
          The NFL does not share where players really are during a play. So this is a drawing: the spot of the ball, run or pass, the side of the field, the air yards,
          the yards after the catch and the total gain all come from the real play-by-play, but where the other dots are is a guess. Plays are passes and runs of 40 yards
          or more, plus long touchdowns.
        </p>
      </Plain>
      {d ? (
        <BigPlayReplays plays={d.plays} seasons={d.seasons} total={d.total} />
      ) : (
        <p className="mt-6 rounded-md border border-chalk/10 bg-pitch p-4">The play data has not been downloaded yet. Run <code>node scripts/fetch-bigplays.mjs</code>.</p>
      )}
    </>
  );
}
