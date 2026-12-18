import Link from "next/link";
import { getModel, manager } from "@/lib/league";
import { rec } from "@/lib/format";
import { Chip, Plain, PageTitle, Scroll } from "@/components/ui";

export const metadata = { title: "Roster timelines" };

export default function RosterTimelines() {
  const m = getModel();
  const seasons = [...m.seasons].reverse();
  const ids = [...new Set(m.seasons.flatMap((s) => s.teams.map((t) => t.ownerId)))].sort(
    (a, b) => Number(manager(b).active) - Number(manager(a).active) || manager(a).name.localeCompare(manager(b).name),
  );
  return (
    <>
      <PageTitle title="Roster timelines" sub="Watch any team's roster change from draft day to its last game." />
      <Plain>
        <p>Pick a manager and a season. Each cell shows that team&apos;s record and opens its timeline.</p>
      </Plain>
      <Scroll>
        <table className="tbl">
          <thead>
            <tr>
              <th>Manager</th>
              {seasons.map((s) => (
                <th key={s.year} className="r">
                  {s.year}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ids.map((id) => (
              <tr key={id}>
                <td>
                  <Chip id={id} />
                </td>
                {seasons.map((s) => {
                  const t = s.teams.find((x) => x.ownerId === id);
                  return (
                    <td key={s.year} className="r num">
                      {t ? (
                        <Link
                          href={`/rosters/history/${encodeURIComponent(id)}/${s.year}`}
                          aria-label={`${manager(id).name} ${s.year}`}
                          className={`inline-block font-semibold underline decoration-chalk/30 underline-offset-4 hover:text-bulb pointer-coarse:py-2 ${t.finish === 1 ? "text-bulb" : ""}`}
                        >
                          {rec(t.wins, t.losses, t.ties)}
                        </Link>
                      ) : (
                        <span className="text-fog/50">-</span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </Scroll>
    </>
  );
}
