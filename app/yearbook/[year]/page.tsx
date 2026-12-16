import { getModel, teamIn } from "@/lib/league";
import { yearbook } from "@/lib/stories";
import { f1, rec } from "@/lib/format";
import { Chip, Plain, PageTitle, Scroll, Section, YearTabs } from "@/components/ui";
import { Confetti } from "@/components/Confetti";

export const dynamicParams = false;
export function generateStaticParams() {
  return getModel().seasons.map((s) => ({ year: String(s.year) }));
}

export async function generateMetadata({ params }: { params: Promise<{ year: string }> }) {
  const { year } = await params;
  return { title: `${year} yearbook` };
}

export default async function Yearbook({ params }: { params: Promise<{ year: string }> }) {
  const year = Number((await params).year);
  const y = yearbook(year);
  const champ = y.champion ? teamIn(year, y.champion) : null;
  const games = y.bracket.filter((g) => g.slots.every((s) => s.ownerId));
  return (
    <>
      <PageTitle title={`${year} yearbook`} sub={y.complete ? "The season in review." : "The season so far. Final results land when the playoffs end."} />
      <YearTabs base="/yearbook" years={getModel().seasons.map((s) => s.year)} active={year} />
      <Plain>
        <p>
          The yearbook is the season on one page: who won, the final table, the awards, and the moments people will remember. You can print it
          from your browser (Print, then save as PDF) to keep a copy.
        </p>
      </Plain>

      {champ && y.champion ? (
        <section className="mt-8 rounded-lg border border-bulb/50 bg-pitch p-6">
          <Confetti />
          <p className="text-fog">{year} champion</p>
          <p className="display text-5xl text-bulb">{champ.teamName}</p>
          <p className="mt-1 text-lg">
            <Chip id={y.champion} /> · {rec(champ.wins, champ.losses, champ.ties)} · {f1(champ.pf)} points
          </p>
          {y.runnerUp && (
            <p className="mt-2 text-fog">
              Beat {teamIn(year, y.runnerUp)?.teamName} in the final. Third place: {y.third ? teamIn(year, y.third)?.teamName : "-"}.
            </p>
          )}
        </section>
      ) : (
        <section className="mt-8 rounded-lg border border-chalk/10 bg-pitch p-6">
          <p className="display text-4xl">Champion to be decided</p>
        </section>
      )}

      <Section title="Awards">
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {y.awards.map((a) => (
            <li key={a.title} className="rounded-md border border-chalk/10 bg-pitch/60 p-4">
              <p className="font-semibold text-bulb">{a.title}</p>
              <p className="mt-1">
                <Chip id={a.who} />
              </p>
              <p className="mt-1 text-sm text-fog">{a.text}</p>
            </li>
          ))}
        </ul>
        <Plain>
          <p>
            Awards are given by the numbers. Luck, lineup efficiency, and draft value are explained on the Glossary page. Trade of the year is the
            trade with the biggest points gap between the two sides.
          </p>
        </Plain>
      </Section>

      <Section title="Moments">
        <ul className="space-y-2">
          {y.moments.map((m) => (
            <li key={m.title} className="rounded-md border border-chalk/10 bg-pitch/60 px-4 py-3">
              <span className="font-semibold text-bulb">{m.title}</span> <span className="text-fog">week {m.week}</span>
              <p>{m.text}</p>
            </li>
          ))}
        </ul>
      </Section>

      {games.length > 0 && (
        <Section title="Playoff results">
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {games.map((g) => (
              <li key={g.id} className="rounded-md border border-chalk/10 bg-pitch/60 px-4 py-3 text-sm">
                <p className="text-fog">
                  {g.label} · week {g.week}
                </p>
                {g.slots.map((s, i) => (
                  <p key={i} className={`flex justify-between ${g.winner && g.winner !== s.ownerId ? "opacity-50" : "font-semibold"}`}>
                    <span>{teamIn(year, s.ownerId!)?.teamName}</span>
                    <span className="num">{s.points != null && s.points > 0 ? s.points.toFixed(2) : ""}</span>
                  </p>
                ))}
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section title="Final standings">
        <Scroll>
          <table className="tbl">
            <thead>
              <tr>
                <th>#</th>
                <th>Team</th>
                <th className="r">Record</th>
                <th className="r">Points for</th>
                <th className="r">Points against</th>
              </tr>
            </thead>
            <tbody>
              {y.teams.map((t) => (
                <tr key={t.rosterId}>
                  <td className="num text-fog">{t.rank}</td>
                  <td>
                    <p className="font-semibold">{t.teamName}</p>
                    <p className="text-sm text-fog">
                      <Chip id={t.ownerId} />
                    </p>
                  </td>
                  <td className="r num">{rec(t.wins, t.losses, t.ties)}</td>
                  <td className="r num">{f1(t.pf)}</td>
                  <td className="r num">{f1(t.pa)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Scroll>
      </Section>
    </>
  );
}
