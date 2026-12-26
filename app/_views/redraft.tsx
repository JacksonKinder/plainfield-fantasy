import { redraft, redraftYears, type RedraftPick } from "@/lib/party";
import { manager } from "@/lib/league";
import { Chip, NameLink, PageTitle, Plain, PlayerLink, Scroll, Section, Takeaway, YearTabs } from "@/components/ui";
import { f1, signed } from "@/lib/format";
import { playerIndex } from "@/lib/lists";

/** Only players who were on a league roster in a game week have a player page. */
function Player({ pid, name, pos }: { pid: string; name: string; pos: string }) {
  const p = playerIndex().get(pid);
  return p && p.weeksRostered > 0 ? (
    <PlayerLink pid={pid} name={name} pos={pos} />
  ) : (
    <span className="font-semibold">
      {name} <span className="font-normal text-fog">{pos}</span>
    </span>
  );
}

export const dynamicParams = false;
export function generateStaticParams() {
  return redraftYears().map((y) => ({ year: String(y) }));
}

export async function generateMetadata({ params }: { params: Promise<{ year: string }> }) {
  const { year } = await params;
  return { title: `${year} re-draft` };
}

function PickRow({ p, show = "delta" }: { p: RedraftPick; show?: "delta" | "value" }) {
  return (
    <tr>
      <td className="num">
        {p.round}.{String(((p.pick - 1) % 12) + 1).padStart(2, "0")}
      </td>
      <td className="font-semibold" style={{ color: manager(p.ownerId).color }}>
        {manager(p.ownerId).name}
      </td>
      <td>
        <Player pid={p.pid} name={p.name} pos={p.pos} />
        {p.keeper && <span className="ml-1 text-xs text-bulb">keeper</span>}
      </td>
      <td className="r num">{f1(p.points)}</td>
      <td className="r num">{signed(p.value)}</td>
      <td className="r num">{p.hindsight}</td>
      {show === "delta" && <td className={`r num font-semibold ${p.delta > 0 ? "text-win" : p.delta < 0 ? "text-loss" : ""}`}>{signed(p.delta, 0)}</td>}
    </tr>
  );
}

export default async function Redraft({ params }: { params: Promise<{ year: string }> }) {
  const year = Number((await params).year);
  const r = redraft(year);
  const byPid = new Map(r.picks.map((p) => [p.pid, p]));
  const hindsightOrder = r.order.map((pid) => byPid.get(pid)!);
  const repl = [...r.replacement].filter((x) => ["QB", "RB", "WR", "TE", "K", "DEF"].includes(x.pos)).sort((a, b) => a.pos.localeCompare(b.pos));
  const head = (
    <thead>
      <tr>
        <th>Pick</th>
        <th>Manager</th>
        <th>Player</th>
        <th className="r">Points</th>
        <th className="r">Value</th>
        <th className="r">Should have gone</th>
        <th className="r">Gap</th>
      </tr>
    </thead>
  );
  return (
    <>
      <PageTitle title={`${year} re-draft`} sub="The same draft, redone with hindsight. Where every pick should have gone." />
      <YearTabs base="/drafts/redraft" years={redraftYears()} active={year} />
      <Plain>
        <p>
          The pool is the {r.picks.length} players drafted in {year}. A player&apos;s <strong>value</strong> is his regular-season points on a league
          roster minus a replacement-level player at his position (the first one who would not have started in a full league). Sorting by value gives
          the hindsight order: <strong>should have gone</strong> is his spot in it, and the <strong>gap</strong> is his real pick minus that spot. A big
          positive gap is a steal, a big negative one a bust.
        </p>
        <p>
          Only weeks a player was on a league roster count, and playoff weeks are left out{r.complete ? "" : `. The ${year} season is not over`}.
        </p>
      </Plain>

      <Section title="Replacement level">
        <ul className="flex flex-wrap gap-3 text-sm">
          {repl.map((x) => (
            <li key={x.pos} className="rounded-md border border-chalk/10 bg-pitch/60 px-3 py-2">
              <span className="font-semibold text-bulb">{x.pos}</span> <span className="num">{f1(x.points)}</span>{" "}
              <span className="text-fog">
                points, the {x.rank}
                {x.rank % 10 === 1 && x.rank !== 11 ? "st" : x.rank % 10 === 2 && x.rank !== 12 ? "nd" : x.rank % 10 === 3 && x.rank !== 13 ? "rd" : "th"} best
                {x.flexShare != null ? `, ${Math.round(x.flexShare * 100)}% of FLEX starts` : ""}
              </span>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="The hindsight first two rounds">
        <Scroll>
          <table className="tbl">
            <thead>
              <tr>
                <th className="r">New pick</th>
                <th>Player</th>
                <th className="r">Value</th>
                <th className="r">Real pick</th>
                <th>Drafted by</th>
              </tr>
            </thead>
            <tbody>
              {hindsightOrder.slice(0, 24).map((p, i) => (
                <tr key={p.pid}>
                  <td className="r num">{i + 1}</td>
                  <td>
                    <Player pid={p.pid} name={p.name} pos={p.pos} />
                  </td>
                  <td className="r num">{signed(p.value)}</td>
                  <td className="r num">{p.pick}</td>
                  <td>
                    <NameLink id={p.ownerId} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Scroll>
      </Section>

      <div className="grid grid-cols-1 gap-x-8 lg:grid-cols-2">
        <Section title="Biggest steals">
          <Scroll>
            <table className="tbl">
              {head}
              <tbody>
                {r.steals.map((p) => (
                  <PickRow key={p.pid} p={p} />
                ))}
              </tbody>
            </table>
          </Scroll>
        </Section>
        <Section title="Biggest busts">
          <Scroll>
            <table className="tbl">
              {head}
              <tbody>
                {r.busts.map((p) => (
                  <PickRow key={p.pid} p={p} />
                ))}
              </tbody>
            </table>
          </Scroll>
        </Section>
      </div>

      <Section
        title="Each manager's re-drafted team"
        note={
          <p className="mt-2 max-w-[68ch] text-fog">
            Everyone keeps their real draft slots, but each pick takes the best value still on the board, with at most 2 QBs, 2 TEs, 1 K and 1 DEF per
            team. Real draft is the total value of the players a manager actually took. The two totals across the league are the same, so this shows
            who drafted above their share.
          </p>
        }
      >
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {r.teams.map((t) => (
            <details key={t.ownerId} className="rounded-md border border-chalk/10 bg-pitch/60 px-4 py-3">
              <summary className="cursor-pointer">
                <Chip id={t.ownerId} link={false} />{" "}
                <span className="text-fog">
                  real draft <span className={`num font-semibold ${t.realValue >= 0 ? "text-win" : "text-loss"}`}>{signed(t.realValue)}</span>,
                  re-drafted <span className="num font-semibold text-chalk">{signed(t.redraftValue)}</span>
                </span>
              </summary>
              <ol className="mt-3 space-y-1 text-sm">
                {t.picks.map((p) => (
                  <li key={p.pick} className="flex justify-between gap-3">
                    <span>
                      <span className="num mr-2 text-fog">
                        {p.round}.{String(((p.pick - 1) % 12) + 1).padStart(2, "0")}
                      </span>
                      {p.name} <span className="text-fog">{p.pos}</span>
                    </span>
                    <span className="num text-fog">{signed(p.value)}</span>
                  </li>
                ))}
              </ol>
            </details>
          ))}
        </div>
      </Section>

      <Section title="Every pick">
        <details className="rounded-md border border-chalk/10 bg-pitch/60 px-4 py-3">
          <summary className="cursor-pointer font-semibold">All {r.picks.length} picks in real draft order</summary>
          <div className="mt-3">
            <Scroll>
              <table className="tbl">
                {head}
                <tbody>
                  {r.picks.map((p) => (
                    <PickRow key={p.pid} p={p} />
                  ))}
                </tbody>
              </table>
            </Scroll>
          </div>
        </details>
      </Section>
      {r.steals[0] && r.busts[0] && (() => {
        const bestReal = [...r.teams].sort((x, y) => y.realValue - x.realValue)[0];
        const gain = [...r.teams].sort((x, y) => y.redraftValue - y.realValue - (x.redraftValue - x.realValue))[0];
        const st = r.steals[0];
        const bu = r.busts[0];
        return (
          <Takeaway
            points={[
              `${manager(bestReal.ownerId).name} had the most real draft value in ${year} (${signed(bestReal.realValue)} points above replacement).`,
              `The biggest steal was ${st.name}, taken at pick ${st.pick} but worth pick ${st.hindsight}. The biggest bust was ${bu.name}, taken at pick ${bu.pick} but worth pick ${bu.hindsight}.`,
              gain && `${manager(gain.ownerId).name} would have gained the most from a redo (${signed(gain.redraftValue - gain.realValue)} points).`,
            ]}
          />
        );
      })()}
    </>
  );
}
