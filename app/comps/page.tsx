import { getModel, teamIn } from "@/lib/league";
import { COMP_COUNT, comps, FEATURES, FORM_WEEKS, OUTLOOK_COUNT, pastCounts, type Profile } from "@/lib/stock";
import { f1, pct, rec, signed } from "@/lib/format";
import { Chip, NameLink, PageTitle, Plain, Scroll, Section, Takeaway } from "@/components/ui";
import { manager } from "@/lib/league";

export const metadata = { title: "Historical comps" };

const PLACES = ["", "Won the title", "Lost in the final", "Finished third", "Finished fourth", "Finished fifth", "Finished sixth"];
const finishText = (p: Profile) => (p.finish != null ? (PLACES[p.finish] ?? `Finished ${p.finish}`) : `Missed the playoffs (ranked ${p.rank})`);

function value(p: Profile, key: (typeof FEATURES)[number]["key"]) {
  if (key === "allPlay" || key === "winRate") return pct(p[key]);
  if (key === "rank") return String(p.rank);
  const raw = key === "ppwZ" ? `${f1(p.ppw)} a week` : key === "swingZ" ? `${f1(p.swing)} sd` : `${f1(p.form)} a week`;
  return (
    <>
      {signed(p[key], 2)} <span className="text-fog">({raw})</span>
    </>
  );
}

export default function Comps() {
  const rows = comps();
  const n = pastCounts();
  const sv = getModel().current;
  const lastRegular = sv.playoffStart - 1;
  return (
    <>
      <PageTitle title="Historical comps" sub={`Which past teams each ${sv.year} team looks most like.`} />
      <Plain>
        <p>
          Each team-season gets a profile from its regular season (weeks 1 to {lastRegular}): all-play win rate, win rate, points per week, weekly
          swings, <strong>form</strong> (last {FORM_WEEKS} weeks) and final rank. Points, swings and form are compared within their own season, so a
          high-scoring year does not inflate anyone.
        </p>
        <p>
          A <strong>comp</strong> is one of the {COMP_COUNT} closest team-seasons from {n.from} to {n.to}. <strong>Match score</strong> is 100 minus 25
          times the distance (never below 0). <strong>Comp outlook</strong> is the share of the {OUTLOOK_COUNT} closest past teams that won the title or
          reached the final, plus their average finish. With only {n.teamSeasons} past team-seasons and {n.champions} champions, this is a story, not a
          forecast.
        </p>
      </Plain>

      {rows.map(({ me, top, outlook }) => {
        const t = teamIn(me.season, me.ownerId);
        const best = top[0];
        return (
          <Section
            key={me.ownerId}
            title={`${me.rank}. ${me.teamName}`}
            note={
              <p className="mt-1 text-fog">
                <Chip id={me.ownerId} /> {t && <span className="num">· {rec(t.wins, t.losses, t.ties)}</span>}
              </p>
            }
          >
            <div className="grid gap-4 lg:grid-cols-2">
              <div>
                <ol className="space-y-2">
                  {top.map((c) => (
                    <li key={`${c.p.season}-${c.p.ownerId}`} className="flex items-center justify-between gap-3 rounded-md border border-chalk/10 bg-pitch/60 px-4 py-3">
                      <span>
                        <span className="num text-fog">{c.p.season}</span> <span className="font-semibold">{c.p.teamName}</span>{" "}
                        <span className="text-sm">
                          (<NameLink id={c.p.ownerId} />)
                        </span>
                        <span className="block text-sm text-fog">{finishText(c.p)}</span>
                      </span>
                      <span className="text-right">
                        <span className="num block text-2xl font-bold text-bulb">{c.score}</span>
                        <span className="block text-xs text-fog">match</span>
                      </span>
                    </li>
                  ))}
                </ol>
                <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-md border border-chalk/10 bg-pitch/60 p-3">
                    <p className="num text-xl font-bold">{pct(outlook.title)}</p>
                    <p className="text-xs text-fog">won the title</p>
                  </div>
                  <div className="rounded-md border border-chalk/10 bg-pitch/60 p-3">
                    <p className="num text-xl font-bold">{pct(outlook.final)}</p>
                    <p className="text-xs text-fog">reached the final</p>
                  </div>
                  <div className="rounded-md border border-chalk/10 bg-pitch/60 p-3">
                    <p className="num text-xl font-bold">{f1(outlook.avgFinish)}</p>
                    <p className="text-xs text-fog">average finish</p>
                  </div>
                </div>
                <p className="mt-1 text-xs text-fog">Comp outlook: the {OUTLOOK_COUNT} closest past team-seasons.</p>
              </div>
              <Scroll>
                <table className="tbl">
                  <thead>
                    <tr>
                      <th>Profile</th>
                      <th className="r">{me.season}</th>
                      <th className="r">Top comp, {best.p.season}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {FEATURES.map((f) => (
                      <tr key={f.key}>
                        <td>{f.label}</td>
                        <td className="r num">{value(me, f.key)}</td>
                        <td className="r num">{value(best.p, f.key)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Scroll>
            </div>
          </Section>
        );
      })}
      {rows.length > 0 && (() => {
        const best = [...rows].sort((a, b) => b.outlook.title - a.outlook.title)[0];
        const worst = [...rows].sort((a, b) => a.outlook.avgFinish - b.outlook.avgFinish).at(-1)!;
        return (
          <Takeaway
            points={[
              best.outlook.title > 0 && `${manager(best.me.ownerId).name} looks most like past title teams: ${pct(best.outlook.title)} of their ${OUTLOOK_COUNT} closest comps won it all.`,
              worst && `${manager(worst.me.ownerId).name}'s comps finished lowest, averaging place ${f1(worst.outlook.avgFinish)}.`,
              "Past teams only tell a story, since the playoffs are a handful of games.",
            ]}
          />
        );
      })()}
    </>
  );
}
