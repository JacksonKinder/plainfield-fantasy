import { Plain, PageTitle } from "@/components/ui";
import { BigPlayReplays } from "@/components/BigPlayReplays";
import { bigPlays, hasBigPlays, playsForPlayer } from "@/lib/bigplays";

export const metadata = { title: "Big play replays" };

type Search = { player?: string; season?: string; week?: string };

export default async function BigPlaysPage({ searchParams }: { searchParams: Promise<Search> }) {
  const q = await searchParams;
  const have = hasBigPlays();
  const d = have ? bigPlays() : null;
  // An alert opens here with ?player=<Sleeper id>&season=&week=: show that player's plays from that week if the data has them.
  let plays = d?.plays ?? [];
  let focusId: string | null = null;
  let notice: string | null = null;
  if (d && q.player && /^\w{1,12}$/.test(q.player) && /^\d{4}$/.test(q.season ?? "") && /^\d{1,2}$/.test(q.week ?? "")) {
    const found = playsForPlayer(q.player, Number(q.season), Number(q.week));
    if (found.length) {
      const ids = new Set(plays.map((p) => p.id));
      plays = [...plays, ...found.filter((p) => !ids.has(p.id))];
      focusId = [...found].sort((a, b) => b.yards - a.yards)[0].id;
    } else {
      notice = `No replay for that play yet. Replays cover passes and runs of 40 yards or more and long touchdowns, and the play-by-play data posts some time after a game. Check back, or browse the biggest plays below.`;
    }
  }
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
        <BigPlayReplays plays={plays} seasons={d.seasons} total={d.total} focusId={focusId} notice={notice} />
      ) : (
        <p className="mt-6 rounded-md border border-chalk/10 bg-pitch p-4">The play data has not been downloaded yet. Run <code>node scripts/fetch-bigplays.mjs</code>.</p>
      )}
    </>
  );
}
