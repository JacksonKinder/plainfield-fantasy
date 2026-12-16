import { playerIndex } from "@/lib/lists";
import { PlayerSearch } from "@/components/PlayerSearch";
import { Plain, PageTitle } from "@/components/ui";

export const metadata = { title: "Players" };

export default function Players() {
  const players = [...playerIndex().values()]
    .filter((p) => p.weeksRostered > 0)
    .sort((a, b) => b.startedPts - a.startedPts)
    .map((p) => {
      const ys = p.seasons.map((s) => s.year);
      return { pid: p.pid, name: p.name, pos: p.pos, pts: p.startedPts, starts: p.weeksStarted, owners: p.owners.length, years: ys.length ? (ys[0] === ys.at(-1) ? `${ys[0]}` : `${ys[0]}-${ys.at(-1)}`) : "" };
    });
  return (
    <>
      <PageTitle title="Players" sub="Every player who has been on a roster in this league." />
      <Plain>
        <p>
          Search any player to see what he has done in <em>this</em> league: which managers owned him, how many points he scored for them, when he
          was drafted, and every add, drop, and trade. Points use this league&apos;s own scoring.
        </p>
      </Plain>
      <PlayerSearch players={players} />
    </>
  );
}
