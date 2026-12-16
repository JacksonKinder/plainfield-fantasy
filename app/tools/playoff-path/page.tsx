import { playoffPath } from "@/lib/labs";
import { pct } from "@/lib/format";
import { Chip, PageTitle, Plain, Scroll, Section } from "@/components/ui";

export const metadata = { title: "Playoff path" };

export default function PlayoffPath() {
  const p = playoffPath();
  const champ = p.complete ? p.champion : null;
  return (
    <>
      <PageTitle title="Playoff path" sub={p.complete ? `The road to the ${p.year} title.` : `What each team needs to win the ${p.year} title.`} />
      <Plain>
        <p>
          Each step is a game a team must win, in order. The win chance for a step comes from a simple model: every team&apos;s scores this season
          are treated as a bell curve around its average, and the team whose draw is higher wins. Where the opponent is not known yet, the chance
          is averaged over everyone who could show up. It is a rough guide, not a promise. Games already played are shown as results.
        </p>
      </Plain>
      {champ && (
        <Section title="The champion's path">
          <p className="mb-2 font-semibold"><Chip id={champ.ownerId} /></p>
          <ol className="list-decimal space-y-1 pl-5">
            {champ.steps.map((s, i) => (
              <li key={i}>{s.text}</li>
            ))}
          </ol>
        </Section>
      )}
      <Section title="Title chances">
        <Scroll>
          <table className="tbl">
            <thead>
              <tr>
                <th>Seed</th>
                <th>Manager</th>
                <th className="r">Average score</th>
                <th className="r">Spread</th>
                <th className="r">Title chance</th>
              </tr>
            </thead>
            <tbody>
              {p.teams.map((t) => (
                <tr key={t.ownerId}>
                  <td className="num">{t.seed}</td>
                  <td><Chip id={t.ownerId} /></td>
                  <td className="r num">{t.mean}</td>
                  <td className="r num">{t.sd}</td>
                  <td className="r num font-semibold">{t.out ? "Out" : pct(t.title)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Scroll>
        <p className="mt-2 text-sm text-fog">Average score and spread (standard deviation) are for regular-season weeks.</p>
      </Section>
      <Section title="What each team needs">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {p.teams.map((t) => (
            <article key={t.ownerId} className="min-w-0 rounded-md border border-chalk/10 bg-pitch/60 p-4">
              <h3 className="display text-2xl">{t.teamName}</h3>
              <p className="text-sm text-fog">Seed {t.seed} - <Chip id={t.ownerId} /></p>
              <ol className="mt-3 list-decimal space-y-2 pl-5">
                {t.steps.map((s, i) => (
                  <li key={i}>
                    {s.text}
                    {s.chance != null && <span className="num ml-2 font-bold text-bulb">{pct(s.chance)}</span>}
                    {s.detail && <span className="block text-sm text-fog">{s.detail}</span>}
                  </li>
                ))}
              </ol>
              {!t.out && <p className="num mt-3 text-sm">Chance of the full run: <span className="font-bold text-bulb">{pct(t.title)}</span></p>}
            </article>
          ))}
        </div>
      </Section>
    </>
  );
}
