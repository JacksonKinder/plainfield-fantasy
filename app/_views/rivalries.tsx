import Link from "next/link";
import { getModel, manager } from "@/lib/league";
import { activeManagers, pair, rivalries } from "@/lib/stats";
import { Chip, Plain, PageTitle, Scroll, Section, Takeaway } from "@/components/ui";
import { TrophyCase } from "@/components/Trophies";

export const metadata = { title: "Rivalries" };

export default function Rivalries() {
  const mgrs = activeManagers();
  const order = Object.keys(getModel().managers);
  const pairHref = (a: string, b: string) => (order.indexOf(a) < order.indexOf(b) ? `/rivalries/${a}/${b}` : `/rivalries/${b}/${a}`);
  const all = rivalries().filter((r) => manager(r.a).active && manager(r.b).active);
  const mostPlayed = [...all].sort((a, b) => b.games - a.games).slice(0, 5);
  const lopsided = [...all].filter((r) => r.games >= 6).sort((a, b) => b.margin / b.games - a.margin / a.games).slice(0, 5);
  const even = [...all].filter((r) => r.games >= 6).sort((a, b) => a.margin / a.games - b.margin / b.games).slice(0, 5);

  const shade = (w: number, l: number) => {
    const g = w + l;
    if (!g) return "transparent";
    const share = w / g;
    return share >= 0.5 ? `rgb(61 240 176 / ${(share - 0.5) * 0.9})` : `rgb(255 122 147 / ${(0.5 - share) * 0.9})`;
  };

  const line = (r: (typeof all)[number]) => (
    <li key={`${r.a}-${r.b}`} className="flex flex-wrap items-center justify-between gap-2 border-b border-chalk/10 py-2">
      <span className="flex flex-wrap items-center gap-2">
        <Chip id={r.a} /> <span className="text-fog">vs</span> <Chip id={r.b} />
      </span>
      <span className="num text-fog">
        {r.aWins}-{r.bWins}
        {r.ties ? `-${r.ties}` : ""} in {r.games} games
      </span>
    </li>
  );

  return (
    <>
      <PageTitle title="Rivalries" sub="Every manager against every other manager, all time." />
      <Plain>
        <p>
          Each box is the row manager&apos;s record against the column manager. Green means the row manager leads, red means the column manager does,
          and deeper colour is more lopsided. Regular-season and playoff games only.
        </p>
      </Plain>
      <Scroll>
        <table className="tbl text-center">
          <thead>
            <tr>
              <th />
              {mgrs.map((c) => (
                <th key={c.id} className="!text-center">
                  <Link href={`/teams/${encodeURIComponent(c.id)}`} className="hover:text-bulb">
                    {c.name.slice(0, 7)}
                  </Link>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {mgrs.map((row) => (
              <tr key={row.id}>
                <td className="text-left font-semibold">
                  <Chip id={row.id} />
                </td>
                {mgrs.map((col) => {
                  if (row.id === col.id) return <td key={col.id} className="bg-chalk/5" />;
                  const p = pair(row.id, col.id);
                  return (
                    <td key={col.id} className="num" style={{ background: shade(p.w, p.l) }} data-tip={`${row.name} vs ${col.name}`} data-tap>
                      <Link href={pairHref(row.id, col.id)} className="block hover:text-bulb">
                        {p.w}-{p.l}
                        {p.t ? `-${p.t}` : ""}
                      </Link>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </Scroll>

      <TrophyCase />

      <div className="grid gap-x-10 lg:grid-cols-2">
        <Section title="Most played">
          <ul>{mostPlayed.map(line)}</ul>
        </Section>
        <Section title="Most one-sided">
          <ul>{lopsided.map(line)}</ul>
          <p className="mt-2 text-sm text-fog">At least 6 games played. Ranked by how far apart the two records are per game.</p>
        </Section>
        <Section title="Most even">
          <ul>{even.map(line)}</ul>
        </Section>
      </div>
      {mostPlayed[0] && (() => {
        const mp = mostPlayed[0];
        const lo = lopsided[0];
        const ev = even[0];
        const rc = (r: typeof mp) => `${r.aWins}-${r.bWins}${r.ties ? `-${r.ties}` : ""}`;
        return (
          <Takeaway
            points={[
              `${manager(mp.a).name} and ${manager(mp.b).name} have played the most (${mp.games} games, ${rc(mp)}).`,
              lo && `The most lopsided rivalry is ${manager(lo.aWins >= lo.bWins ? lo.a : lo.b).name} over ${manager(lo.aWins >= lo.bWins ? lo.b : lo.a).name}, ${lo.aWins >= lo.bWins ? rc(lo) : `${lo.bWins}-${lo.aWins}${lo.ties ? `-${lo.ties}` : ""}`} over ${lo.games} games.`,
              ev && `The most even is ${manager(ev.a).name} vs ${manager(ev.b).name}, ${rc(ev)}.`,
              "Lopsided and even lists need 6 or more games, so a small series never looks like a rivalry.",
            ]}
          />
        );
      })()}
    </>
  );
}
