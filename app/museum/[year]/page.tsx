import Link from "next/link";
import { getModel } from "@/lib/league";
import { hall } from "@/lib/museum";
import { artifactRules } from "@/lib/meta/museum";
import { Plain, PageTitle, Section, YearTabs } from "@/components/ui";
import { MuseumArtifact, MuseumStyles, MuseumTrophy, MuseumWall } from "@/components/Museum";

export const dynamicParams = false;
export function generateStaticParams() {
  return getModel().seasons.map((s) => ({ year: String(s.year) }));
}

export async function generateMetadata({ params }: { params: Promise<{ year: string }> }) {
  const { year } = await params;
  return { title: `${year} hall, museum` };
}

export default async function MuseumHall({ params }: { params: Promise<{ year: string }> }) {
  const year = Number((await params).year);
  const h = hall(year);
  return (
    <>
      <MuseumStyles />
      <PageTitle
        title={`${year} hall`}
        sub={h.complete ? "The season's artifacts, under glass." : "Still being curated. What exists is on the walls; the rest arrives when the season ends."}
      />
      <YearTabs base="/museum" years={getModel().seasons.map((s) => s.year)} active={year} />
      <Plain>
        <p>
          Each plaque is picked by a fixed rule and written from the season&apos;s real numbers. A season with nothing that fits a rule leaves that
          spot empty. Back to the <Link href="/museum" className="text-bulb hover:underline">floor plan</Link>.
        </p>
        <dl className="space-y-1">
          {artifactRules.map(([t, d]) => (
            <div key={t}>
              <dt className="inline font-semibold">{t}: </dt>
              <dd className="inline">{d}</dd>
            </div>
          ))}
        </dl>
      </Plain>

      {!h.complete && (
        <section aria-labelledby="curating" className="mt-8 rounded-lg border border-dashed border-bulb/60 bg-pitch px-5 py-4">
          <h2 id="curating" className="display text-3xl text-bulb">
            Still being curated
          </h2>
          <p className="mt-2 max-w-[68ch]">
            The {year} season is still being played. The champion&apos;s trophy and the final places on the standings wall arrive when the season
            ends. The numbers on the other plaques count finished games only and can still change.
          </p>
        </section>
      )}

      {h.trophy && (
        <div className="mt-8">
          <MuseumTrophy trophy={h.trophy} year={year} />
        </div>
      )}

      {h.plaques.length > 0 && (
        <Section title="On the walls">
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {h.plaques.map((p, i) => (
              <MuseumArtifact key={p.key} plaque={p} i={i + 1} teams={h.teamCount} cutoff={h.playoffTeams} year={year} />
            ))}
          </div>
        </Section>
      )}

      <Section
        title="The standings wall"
        note={<p className="mt-1 text-fog">{h.complete ? "Final places." : "Regular-season order for now. Final places are hung when the playoffs end."}</p>}
      >
        <MuseumWall wall={h.wall} complete={h.complete} />
      </Section>
    </>
  );
}
