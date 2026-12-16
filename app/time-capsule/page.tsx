import { manager } from "@/lib/league";
import { timeCapsule } from "@/lib/keepsake";
import { PageTitle, Plain, Section } from "@/components/ui";

export const metadata = { title: "Time capsule" };

export default function TimeCapsule() {
  const { seasons, managers } = timeCapsule();
  const name = (id: string) => manager(id).name;
  const withEntries = seasons.filter((s) => s.entries.length > 0);

  return (
    <>
      <PageTitle title="Time capsule" sub="Lock in your picks before the season. Find out who was right at the end." />
      <Plain>
        <p>
          Each manager predicts the champion, the last place team and the top scorer, plus one bold take. The picks are saved in a file in the site,
          and once that season is complete each pick is scored automatically: 1 point per correct pick, 3 points at most. Bold takes are not scored.
        </p>
      </Plain>

      <Section title="How to add predictions">
        <ol className="max-w-[68ch] list-decimal space-y-2 pl-5">
          <li>
            Before the season starts, open <span className="num">data/predictions.json</span> in the site files.
          </li>
          <li>
            Under that season&apos;s <span className="num">entries</span>, add one entry per manager with the fields{" "}
            <span className="num">ownerId</span>, <span className="num">champion</span>, <span className="num">lastPlace</span>,{" "}
            <span className="num">topScorer</span> and <span className="num">boldTake</span>. Each of the first four is a manager id from the list
            below.
          </li>
          <li>
            Set <span className="num">lockedAt</span> to the date you locked the picks, then rebuild the site. Do not change picks after the season
            starts.
          </li>
          <li>
            When the season ends, last place is the team ranked last in the final standings and the top scorer is the team with the most points
            for.
          </li>
        </ol>
        <details className="mt-4 rounded-md border border-chalk/10 bg-pitch/60 p-4">
          <summary className="cursor-pointer font-semibold">Manager ids to copy</summary>
          <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {managers.map((m) => (
              <li key={m.id} className="min-w-0 break-words text-sm">
                <span className="font-semibold">{m.name}</span> <span className="num text-fog">{m.id}</span>
              </li>
            ))}
          </ul>
        </details>
      </Section>

      {withEntries.length === 0 ? (
        <Section title="Predictions">
          <div className="rounded-md border border-chalk/10 bg-pitch/60 px-4 py-8 text-center">
            <p className="display text-2xl">No predictions yet</p>
            <p className="mt-1 text-fog">When picks are added to the file, they show up here and get scored when the season ends.</p>
          </div>
        </Section>
      ) : (
        withEntries.map((s) => (
          <Section key={s.year} title={`${s.year} predictions`}>
            <p className="text-fog">
              Season status: {s.status}
              {s.lockedAt ? `. Locked ${s.lockedAt}.` : ". Not locked yet."}
            </p>
            {s.truth && (
              <p className="mt-2">
                Results: champion <span className="font-semibold">{name(s.truth.champion)}</span>, last place{" "}
                <span className="font-semibold">{name(s.truth.lastPlace)}</span>, top scorer{" "}
                <span className="font-semibold">{name(s.truth.topScorer)}</span>.
              </p>
            )}
            <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {(s.truth ? s.scores : s.entries.map((entry) => ({ entry, points: null, hits: null }))).map(({ entry, points, hits }) => (
                <li key={entry.ownerId} className="min-w-0 rounded-md border border-chalk/10 bg-pitch/60 p-4 text-sm">
                  <p className="flex justify-between gap-3 font-semibold">
                    <span>{name(entry.ownerId)}</span>
                    {points != null && <span className="num text-bulb">{points} of 3</span>}
                  </p>
                  <p className={hits ? (hits.champion ? "text-win" : "text-fog") : ""}>Champion: {name(entry.champion)}</p>
                  <p className={hits ? (hits.lastPlace ? "text-win" : "text-fog") : ""}>Last place: {name(entry.lastPlace)}</p>
                  <p className={hits ? (hits.topScorer ? "text-win" : "text-fog") : ""}>Top scorer: {name(entry.topScorer)}</p>
                  {entry.boldTake && <p className="mt-2 italic">&ldquo;{entry.boldTake}&rdquo;</p>}
                </li>
              ))}
            </ul>
          </Section>
        ))
      )}
    </>
  );
}
