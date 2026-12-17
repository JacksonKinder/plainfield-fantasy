import Link from "next/link";
import { manager } from "@/lib/league";
import { bouts, marquee, type BoutRow } from "@/lib/fight";
import { rec } from "@/lib/format";
import { NameLink, Plain, PageTitle, Scroll, Section } from "@/components/ui";
import { FightRules } from "./rules";

export const metadata = { title: "Fight night" };

const href = (x: BoutRow) => `/fight-night/${encodeURIComponent(x.a)}/${encodeURIComponent(x.b)}`;
const call = (x: BoutRow) => (x.verdict.winner ? `${manager(x.verdict.winner === "a" ? x.a : x.b).name} by ${x.verdict.kind.toLowerCase()}` : "Draw");

function Card({ x }: { x: BoutRow }) {
  return (
    <Link href={href(x)} className="block rounded-md border border-chalk/10 bg-sideline p-3 hover:border-bulb/60">
      <p className="font-semibold">
        <span style={{ color: manager(x.a).color }}>{manager(x.a).name}</span> <span className="text-fog">vs</span>{" "}
        <span style={{ color: manager(x.b).color }}>{manager(x.b).name}</span>
      </p>
      <p className="mt-1 text-sm text-fog">
        <span className="num">{rec(x.aWins, x.bWins, x.ties)}</span> in {x.meetings} meetings · heat <span className="num">{x.heat}</span>
      </p>
      <p className="mt-1 text-sm text-bulb">{call(x)}</p>
    </Link>
  );
}

export default function FightNight() {
  const all = bouts();
  const mq = marquee();
  return (
    <>
      <PageTitle title="Fight night" sub="Every head-to-head series in league history, scored like a title fight." />
      <Plain>
        <FightRules />
        <p>
          <strong>Marquee bouts</strong> are the 3 pairs with the most meetings, the 3 with the closest records (smallest gap in wins, more
          meetings first) and the 3 with the highest rivalry heat score. Records read from the first-named manager&apos;s side.
        </p>
      </Plain>

      <Section title="Marquee bouts">
        <div className="grid gap-6 md:grid-cols-3">
          {(
            [
              ["Most meetings", mq.most],
              ["Closest records", mq.closest],
              ["Highest rivalry heat", mq.hottest],
            ] as const
          ).map(([title, list]) => (
            <div key={title}>
              <h3 className="mb-2 font-semibold text-bulb">{title}</h3>
              <div className="space-y-2">
                {list.map((x) => (
                  <Card key={`${x.a}|${x.b}`} x={x} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Every bout">
        <Scroll>
          <table className="tbl">
            <thead>
              <tr>
                <th>Bout</th>
                <th className="r">Meetings</th>
                <th className="r">Record</th>
                <th>Verdict</th>
                <th className="r">Heat</th>
              </tr>
            </thead>
            <tbody>
              {all.map((x) => (
                <tr key={`${x.a}|${x.b}`}>
                  <td>
                    <NameLink id={x.a} /> <span className="text-fog">vs</span> <NameLink id={x.b} />
                  </td>
                  <td className="r num">{x.meetings}</td>
                  <td className="r num">{rec(x.aWins, x.bWins, x.ties)}</td>
                  <td>
                    <Link href={href(x)} className="text-bulb underline">
                      {call(x)}
                    </Link>
                  </td>
                  <td className="r num">{x.heat}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Scroll>
      </Section>
    </>
  );
}
