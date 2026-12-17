import Link from "next/link";
import { manager } from "@/lib/league";
import { bout, boutPairs, type Corner } from "@/lib/fight";
import { f1, f2, rec, signed } from "@/lib/format";
import { Chip, Plain, PageTitle, Scroll, Section } from "@/components/ui";
import { FightRules } from "../../rules";

export const dynamicParams = false;
export function generateStaticParams() {
  return boutPairs().map(([a, b]) => ({ a, b }));
}

export async function generateMetadata({ params }: { params: Promise<{ a: string; b: string }> }) {
  const { a, b } = await params;
  return { title: `Fight night: ${manager(a).name} vs ${manager(b).name}` };
}

const TAPE: [string, (c: Corner) => string][] = [
  ["Career record", (c) => rec(...c.record)],
  ["Titles", (c) => String(c.titles)],
  ["Playoff trips", (c) => String(c.playoffs)],
  ["Points per week", (c) => f1(c.perWeek)],
  ["Best week", (c) => (c.best ? `${f2(c.best.pts)} (${c.best.season} week ${c.best.week})` : "-")],
  ["Current Elo", (c) => (c.elo == null ? "-" : String(c.elo))],
  ["Seasons in the league", (c) => String(c.seasons)],
  ["Draft reach", (c) => (c.reach == null ? "-" : signed(c.reach, 1))],
  ["Head-to-head record", (c) => rec(...c.h2h)],
];

export default async function Bout({ params }: { params: Promise<{ a: string; b: string }> }) {
  const { a, b } = await params;
  const x = bout(a, b);
  const A = manager(a), B = manager(b);
  const nameOf = (s: "a" | "b" | null) => (s === "a" ? A.name : s === "b" ? B.name : "");
  const v = x.verdict;
  return (
    <>
      <PageTitle title={`${A.name} vs ${B.name}`} sub={`Fight night: ${x.rounds.length} rounds since ${x.rounds[0]?.season}, scored like a title fight.`} />
      <Plain>
        <FightRules />
        <p>
          The tale of the tape compares both careers. Points per week and best week count regular-season and title-bracket games. Draft reach is
          how many picks before ADP a manager takes players on average (negative means after).
        </p>
      </Plain>

      <div className="light-up mt-6 rounded-lg border border-bulb/40 bg-pitch p-6 text-center" style={{ ["--i" as string]: 0 }}>
        <p className="text-sm uppercase tracking-widest text-fog">The verdict</p>
        <p className="display mt-1 text-4xl text-bulb sm:text-5xl">{v.winner ? `${nameOf(v.winner)} wins` : "Draw"}</p>
        <p className="mt-1 text-fog">
          {v.winner ? `by ${v.kind.toLowerCase()}` : "the judges could not separate them"} · cards{" "}
          {x.judges.filter((j) => j.winner === "a").length}-{x.judges.filter((j) => j.winner === "b").length}-{x.judges.filter((j) => !j.winner).length}
        </p>
      </div>

      <Section title="Tale of the tape">
        <div className="grid grid-cols-[1fr_auto_1fr] overflow-hidden rounded-lg border border-chalk/10 bg-pitch">
          {[x.tape[0], null, x.tape[1]].map((c, i) =>
            c ? (
              <div
                key={c.id}
                className={`border-t-4 p-4 motion-safe:animate-[rise_600ms_ease_both] ${i === 0 ? "text-right" : "text-left"}`}
                style={{ borderColor: manager(c.id).color, background: `linear-gradient(180deg, ${manager(c.id).color}26, transparent 60%)` }}
              >
                <Chip id={c.id} />
                <p className="mt-1 text-xs uppercase tracking-widest text-fog">{i === 0 ? "Corner A" : "Corner B"}</p>
              </div>
            ) : (
              <div key="mid" className="grid place-items-center border-t-4 border-chalk/10 px-3">
                <span className="display text-3xl text-fog">vs</span>
              </div>
            ),
          )}
          {TAPE.map(([label, f]) => (
            <div key={label} className="contents">
              <p className="num border-t border-chalk/10 px-4 py-2 text-right font-semibold" style={{ color: A.color }}>
                {f(x.tape[0])}
              </p>
              <p className="border-t border-chalk/10 px-3 py-2 text-center text-sm text-fog">{label}</p>
              <p className="num border-t border-chalk/10 px-4 py-2 font-semibold" style={{ color: B.color }}>
                {f(x.tape[1])}
              </p>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Round by round">
        <Scroll>
          <table className="tbl">
            <thead>
              <tr>
                <th>Round</th>
                <th>When</th>
                <th className="r">{A.name}</th>
                <th className="r">{B.name}</th>
                <th className="r">Margin</th>
                <th>Result</th>
                <th className="r">Card</th>
              </tr>
            </thead>
            <tbody>
              {x.rounds.map((r) => (
                <tr key={r.n} className="light-up" style={{ ["--i" as string]: r.n }}>
                  <td className="num text-fog">{r.n}</td>
                  <td className="num">
                    {r.season} week {r.week}
                    {r.label ? <span className="text-bulb"> · {r.label}</span> : null}
                  </td>
                  <td className={`r num ${r.winner === "a" ? "font-bold" : "text-fog"}`}>{f2(r.aPts)}</td>
                  <td className={`r num ${r.winner === "b" ? "font-bold" : "text-fog"}`}>{f2(r.bPts)}</td>
                  <td className="r num">{f2(r.margin)}</td>
                  <td className={r.result === "Knockout" ? "font-semibold text-loss" : ""}>
                    {r.result}
                    {r.winner ? <span className="text-fog"> for {nameOf(r.winner)}</span> : null}
                  </td>
                  <td className="r num">
                    {r.aCard}-{r.bCard}
                  </td>
                </tr>
              ))}
              <tr>
                <td colSpan={6} className="text-fog">
                  Card total ({A.name} first)
                </td>
                <td className="r num font-semibold">
                  {x.cards[0]}-{x.cards[1]}
                </td>
              </tr>
            </tbody>
          </table>
        </Scroll>
      </Section>

      <Section title="Judges' cards">
        <div className="grid gap-3 sm:grid-cols-3">
          {x.judges.map((j) => (
            <div key={j.title} className="rounded-md border border-chalk/10 bg-sideline p-4">
              <p className="font-semibold text-bulb">{j.title}</p>
              <p className="text-sm text-fog">{j.rule}</p>
              <p className="num mt-2 text-2xl">
                <span style={{ color: A.color }}>{Number.isInteger(j.a) ? j.a : f2(j.a)}</span>
                <span className="text-fog"> - </span>
                <span style={{ color: B.color }}>{Number.isInteger(j.b) ? j.b : f2(j.b)}</span>
              </p>
              <p className="mt-1 text-sm">{j.empty ? "No playoff meetings: scored a draw" : j.winner ? `Scores it for ${nameOf(j.winner)}` : "Scores it a draw"}</p>
            </div>
          ))}
        </div>
      </Section>

      <p className="mt-8 text-sm text-fog">
        <Link href="/fight-night" className="text-bulb underline">
          Back to fight night
        </Link>{" "}
        ·{" "}
        <Link href={x.rivalryHref} className="text-bulb underline">
          Full rivalry page
        </Link>
      </p>
    </>
  );
}
