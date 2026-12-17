import { getModel, teamIn } from "@/lib/league";
import { COMP_COUNT, comps, FEATURES, FORM_WEEKS, OUTLOOK_COUNT, pastCounts, type Profile } from "@/lib/stock";
import { f1, pct, rec, signed } from "@/lib/format";
import { Chip, NameLink, PageTitle, Plain, Scroll, Section } from "@/components/ui";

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
      <PageTitle title="Historical comps" sub={`Which past team-seasons each ${sv.year} team looks most like, and what became of them.`} />
      <Plain>
        <p>
          Every team-season gets a profile from its regular season (weeks 1 to {lastRegular}): its <strong>all-play win rate</strong>, its{" "}
          <strong>win rate</strong> (wins plus half of ties, over games), its points per week, its weekly swings (the standard deviation of its
          weekly scores), its <strong>form</strong> (average score over the last {FORM_WEEKS} regular-season weeks, {lastRegular - FORM_WEEKS + 1}{" "}
          to {lastRegular}) and its final regular-season rank.
        </p>
        <p>
          Points, swings and form are first turned into <strong>z-scores within their own season</strong>, so a high-scoring year does not make
          every team in it look strong: 0 is that season&apos;s average and +1 is one standard deviation above it. Then each of the six features is
          put on the same scale across all {n.total} team-seasons, each counts the same, and the distance between two teams is the straight-line
          (Euclidean) distance between their profiles.
        </p>
        <p>
          A <strong>comp</strong> is one of the {COMP_COUNT} closest team-seasons from {n.from} to {n.to}. The <strong>match score</strong> is
          100 minus 25 times the distance, rounded and never below 0, so a distance of 1 scores 75 and a distance of 4 or more scores 0. The{" "}
          <strong>comp outlook</strong> looks at the {OUTLOOK_COUNT} closest past team-seasons: the share that won the title, the share that
          reached the final, and their average finish, where playoff teams count their playoff place (1 to 6) and the rest count their
          regular-season rank (7 to 12).
        </p>
        <p>
          There are only {n.teamSeasons} past team-seasons and {n.champions} champions to compare against, so this is a story, not a forecast.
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
    </>
  );
}
