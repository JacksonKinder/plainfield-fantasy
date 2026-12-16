import Link from "next/link";
import { notFound } from "next/navigation";
import { greatestGames, dramaById, replay, DRAMA_MAX, type SlotLine } from "@/lib/insights";
import { manager } from "@/lib/league";
import { f1, f2, rec } from "@/lib/format";
import { Chip, Plain, PageTitle, Scroll, Section, PlayerLink } from "@/components/ui";

export const dynamicParams = false;
export function generateStaticParams() {
  return greatestGames().map((g) => ({ id: g.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const g = dramaById((await params).id);
  return { title: g ? `${g.winner.teamName} over ${g.loser.teamName}, ${g.season}` : "Greatest game" };
}

function Player({ p }: { p?: SlotLine }) {
  if (!p) return <span className="text-fog">none</span>;
  return p.linked ? <PlayerLink pid={p.pid} name={p.name} pos={p.pos} /> : <span className="font-semibold">{p.name} <span className="font-normal text-fog">{p.pos}</span></span>;
}

export default async function GamePage({ params }: { params: Promise<{ id: string }> }) {
  const g = dramaById((await params).id);
  if (!g) notFound();
  const rank = greatestGames().findIndex((x) => x.id === g.id) + 1;
  const r = replay(g);
  const stakes = g.kind === "playoff" ? `${g.label} (playoffs)` : "Regular season";
  const prior = g.prior;
  const parts: [string, number, number, string][] = [
    ["Closeness", g.parts.close, DRAMA_MAX.close, `A margin of ${f2(g.margin)} points.`],
    ["Shootout", g.parts.points, DRAMA_MAX.points, `${f1(g.combined)} points combined.`],
    ["Stakes", g.parts.stakes, DRAMA_MAX.stakes, stakes + "."],
    [
      "Upset",
      g.parts.upset,
      DRAMA_MAX.upset,
      g.kind === "playoff"
        ? `The winner was seed ${g.winner.seed} and the loser was seed ${g.loser.seed} after the regular season.`
        : "Only playoff games can score upset points.",
    ],
    [
      "Rivalry",
      g.parts.rivalry,
      DRAMA_MAX.rivalry,
      prior.games ? `${prior.games} earlier meetings, ${rec(prior.winnerWins, prior.loserWins, prior.ties)} for the winner.` : "First ever meeting.",
    ],
  ];
  return (
    <>
      <PageTitle title={`${g.winner.teamName} over ${g.loser.teamName}`} sub={`${g.season}, week ${g.week}. Number ${rank} of the 25 greatest games, drama score ${f1(g.score)}.`} />
      <p className="mt-4">
        <Link href="/greatest-games" className="text-sm font-semibold text-bulb hover:underline">
          All 25 greatest games
        </Link>
      </p>

      <Section title="Replay card">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:items-center">
          {[g.winner, g.loser].map((s, i) => (
            <div key={s.rosterId} className={`rounded-md border p-4 ${i === 0 ? "border-win/50 bg-pitch" : "border-chalk/10 bg-pitch/60"} ${i === 1 ? "sm:order-3" : ""}`}>
              <p className="text-sm text-fog">{i === 0 ? "Winner" : "Loser"}, {g.kind === "playoff" ? `seed ${s.seed}` : `finished the regular season #${s.seed}`}</p>
              <p className="display text-3xl">{s.teamName}</p>
              <p className="text-sm" style={{ color: manager(s.ownerId).color }}>
                <Chip id={s.ownerId} />
              </p>
              <p className="num mt-2 text-4xl font-bold">{f2(s.points)}</p>
            </div>
          ))}
          <p className="text-center text-fog sm:order-2">beat</p>
        </div>
        <dl className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-md border border-chalk/10 bg-pitch/60 p-3">
            <dt className="text-sm text-fog">Margin</dt>
            <dd className="num text-2xl font-bold">{f2(g.margin)}</dd>
          </div>
          <div className="rounded-md border border-chalk/10 bg-pitch/60 p-3">
            <dt className="text-sm text-fog">Stakes</dt>
            <dd className="text-xl font-bold">{stakes}</dd>
          </div>
          <div className="rounded-md border border-chalk/10 bg-pitch/60 p-3">
            <dt className="text-sm text-fog">Head to head going in</dt>
            <dd className="num text-xl font-bold">
              {prior.games ? `${rec(prior.winnerWins, prior.loserWins, prior.ties)} for the winner` : "First meeting"}
            </dd>
          </div>
        </dl>
      </Section>

      <Section title="Starting lineups, slot by slot">
        <Scroll>
          <table className="tbl">
            <thead>
              <tr>
                <th>Slot</th>
                <th>{g.winner.teamName}</th>
                <th className="r">Pts</th>
                <th className="r">Pts</th>
                <th>{g.loser.teamName}</th>
                <th>Slot won by</th>
              </tr>
            </thead>
            <tbody>
              {r.slots.map((s, i) => (
                <tr key={i}>
                  <td className="num text-fog">{s.a?.slot ?? s.b?.slot}</td>
                  <td className={s.winner === "a" ? "" : "text-fog"}>
                    <Player p={s.a} />
                  </td>
                  <td className={`r num ${s.winner === "a" ? "font-bold text-win" : ""}`}>{s.a ? f1(s.a.points) : ""}</td>
                  <td className={`r num ${s.winner === "b" ? "font-bold text-win" : ""}`}>{s.b ? f1(s.b.points) : ""}</td>
                  <td className={s.winner === "b" ? "" : "text-fog"}>
                    <Player p={s.b} />
                  </td>
                  <td className="text-sm text-fog">{s.winner === "a" ? g.winner.teamName : s.winner === "b" ? g.loser.teamName : "Even"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Scroll>
        <p className="mt-3 max-w-[68ch] text-sm text-fog">
          {g.winner.teamName} won {r.winnerSlotWins} slots and {g.loser.teamName} won {r.loserSlotWins}.
          {r.bestSlot?.a && r.bestSlot.b
            ? ` The biggest single swing was at ${r.bestSlot.a.slot}, where ${r.bestSlot.edge > 0 ? r.bestSlot.a.name : r.bestSlot.b.name} outscored the other side by ${f1(Math.abs(r.bestSlot.edge))}.`
            : ""}{" "}
          Slot points add up to the starters&apos; total; the game score can differ slightly if Sleeper applied a manual score change.
        </p>
      </Section>

      <Section title="Why it ranks here">
        <Scroll>
          <table className="tbl">
            <thead>
              <tr>
                <th>Part</th>
                <th className="r">Points</th>
                <th className="r">Out of</th>
                <th>What drove it</th>
              </tr>
            </thead>
            <tbody>
              {parts.map(([name, v, max, why]) => (
                <tr key={name}>
                  <td className="font-semibold">{name}</td>
                  <td className="r num">{f1(v)}</td>
                  <td className="r num text-fog">{max}</td>
                  <td className="text-sm text-fog">{why}</td>
                </tr>
              ))}
              <tr>
                <td className="font-semibold">Total</td>
                <td className="r num font-bold text-bulb">{f1(g.score)}</td>
                <td className="r num text-fog">100</td>
                <td />
              </tr>
            </tbody>
          </table>
        </Scroll>
        <Plain>
          <p>
            Seeds are regular season finish: 1 is the team with the most wins, and points scored break ties. The head to head record counts every
            regular season and playoff game the two managers played before this one.
          </p>
        </Plain>
      </Section>
    </>
  );
}
