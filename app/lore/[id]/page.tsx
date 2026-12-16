import Link from "next/link";
import { identityIds, identityOf, lore } from "@/lib/identity";
import { manager } from "@/lib/league";
import { careers } from "@/lib/stats";
import { f1, f2, signed } from "@/lib/format";
import { NameLink, PageTitle, Scroll, Section } from "@/components/ui";

export const dynamicParams = false;
export function generateStaticParams() {
  return identityIds().map((id) => ({ id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const id = decodeURIComponent((await params).id);
  return { title: `${manager(id).name} lore` };
}

const finishText = (f: number | null, made: boolean) => (f === 1 ? "Champion" : f === 2 ? "Runner up" : f ? `Finished ${f}` : made ? "Made playoffs" : "Missed playoffs");

export default async function Lore({ params }: { params: Promise<{ id: string }> }) {
  const id = decodeURIComponent((await params).id);
  const me = manager(id);
  const c = careers().find((x) => x.id === id)!;
  const x = identityOf(id);
  const L = lore(id);
  const first = L.seasons[0]?.year;
  const rows: [string, React.ReactNode][] = [
    ["Archetype", x.archetype.name],
    ["Seasons", `${c.seasons}${first ? ` (since ${first})` : ""}`],
    ["Record", `${c.wins}-${c.losses}${c.ties ? `-${c.ties}` : ""}`],
    ["Titles", String(c.titles)],
    ["Best season", L.best ? `${L.best.season}, ${L.best.wins}-${L.best.losses}` : "-"],
    ["Worst season", L.worst ? `${L.worst.season}, ${L.worst.wins}-${L.worst.losses}` : "-"],
    ["Biggest trade win", L.tradeWin ? `${L.tradeWin.season}, ${signed(L.tradeWin.net)} points` : "-"],
    ["Best pickup", L.pickup ? `${L.pickup.name}, ${L.pickup.season}` : "-"],
    ["Best draft pick", L.draftPick ? `${L.draftPick.name}, ${L.draftPick.year}` : "-"],
    ["Worst loss", L.worstLoss ? `${f2(L.worstLoss.points)} to ${f2(L.worstLoss.oppPoints)}, ${L.worstLoss.season}` : "-"],
    ["Top rival", L.rival ? <NameLink key="r" id={L.rival.id} /> : "-"],
  ];
  return (
    <>
      <PageTitle title={me.name} sub="League lore" />
      <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-[minmax(0,1fr)_18rem]">
        <article className="min-w-0 space-y-6 md:order-1">
          <p>
            <strong>{me.name}</strong> is {me.active ? "an active" : "a former"} manager in Plainfield Fantasy with {c.seasons} season{c.seasons === 1 ? "" : "s"} on record,
            a {c.wins}-{c.losses}{c.ties ? `-${c.ties}` : ""} lifetime mark and {c.titles} title{c.titles === 1 ? "" : "s"}. The numbers mark them as a{" "}
            <strong>{x.archetype.name.toLowerCase()}</strong>: {x.archetype.blurb.charAt(0).toLowerCase()}{x.archetype.blurb.slice(1)}
          </p>
          <Section title="Seasons">
            <Scroll>
              <table className="tbl">
                <thead>
                  <tr>
                    <th>Year</th>
                    <th>Team name</th>
                    <th className="r">Record</th>
                    <th className="r">Points</th>
                    <th>Result</th>
                  </tr>
                </thead>
                <tbody>
                  {L.seasons.map((s) => (
                    <tr key={s.year}>
                      <td className="num">{s.year}</td>
                      <td className="break-words">{s.teamName}</td>
                      <td className="r num">{s.record}</td>
                      <td className="r num">{f1(s.pf)}</td>
                      <td>{s.complete ? finishText(s.finish, s.madePlayoffs) : "In progress"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Scroll>
          </Section>
          <Section title="Notable moments">
            <ul className="list-disc space-y-2 pl-5">
              {L.tradeWin && (
                <li>
                  Best trade ({L.tradeWin.season}): got {L.tradeWin.gets.join(", ") || "picks only"} for {L.tradeWin.gives.join(", ") || "picks only"}, a net of{" "}
                  <span className="num">{signed(L.tradeWin.net)}</span> points.
                </li>
              )}
              {L.pickup && (
                <li>
                  Best pickup ({L.pickup.season}): {L.pickup.name} ({L.pickup.pos}) scored <span className="num">{f1(L.pickup.started)}</span> points in {L.pickup.weeks} starts.
                </li>
              )}
              {L.draftPick && (
                <li>
                  Best draft pick ({L.draftPick.year}): {L.draftPick.name} ({L.draftPick.pos}), round {L.draftPick.round} pick {L.draftPick.pick}, <span className="num">+{f1(L.draftPick.value)}</span> points above the picks around him.
                </li>
              )}
              {L.worstLoss && (
                <li>
                  Worst loss ({L.worstLoss.season} week {L.worstLoss.week}): <span className="num">{f2(L.worstLoss.points)}</span> to <span className="num">{f2(L.worstLoss.oppPoints)}</span> against {L.worstLoss.oppName}.
                </li>
              )}
              {L.rival && (
                <li>
                  Top rival: <NameLink id={L.rival.id} />, the most heated series by our feud score ({L.rival.feud} of 100). Record against: {L.rival.wins}-{L.rival.losses}
                  {L.rival.ties ? `-${L.rival.ties}` : ""} in {L.rival.games} meetings.
                </li>
              )}
            </ul>
          </Section>
          <p className="flex flex-wrap gap-4 text-sm">
            <Link href={`/teams/${encodeURIComponent(id)}`} className="text-bulb hover:underline">
              Full team page
            </Link>
            <Link href={`/cards/${encodeURIComponent(id)}`} className="text-bulb hover:underline">
              Collectible card
            </Link>
          </p>
        </article>
        <aside className="min-w-0 self-start rounded-lg border border-chalk/15 bg-pitch/60 md:order-2">
          <p className="display rounded-t-lg px-4 py-2 text-xl text-turf" style={{ background: me.color }}>
            {me.name}
          </p>
          <dl className="px-4 py-2 text-sm">
            {rows.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-3 border-b border-chalk/10 py-1.5 last:border-0">
                <dt className="shrink-0 text-fog">{k}</dt>
                <dd className="num min-w-0 break-words text-right">{v}</dd>
              </div>
            ))}
          </dl>
        </aside>
      </div>
    </>
  );
}
