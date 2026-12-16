import { floorPlan } from "@/lib/museum";
import { terms } from "@/lib/meta/museum";
import { Plain, PageTitle } from "@/components/ui";
import { MuseumDoor, MuseumStyles } from "@/components/Museum";

export const metadata = { title: "Museum" };

const rules = terms.filter(([t]) => t === "Headline artifact" || t === "Still being curated");

export default function Museum() {
  const doors = floorPlan();
  return (
    <>
      <MuseumStyles />
      <PageTitle title="Museum" sub="Every season has its own hall. Pick a door to walk in." />
      <Plain>
        <p>
          The museum keeps one exhibit hall for each season. Inside, the season&apos;s artifacts hang on plaques: the champion&apos;s trophy, the
          record week, the heist, the steal, the waiver find, the heartbreak, the comeback or collapse, and the standings wall. Each plaque is written
          from the league&apos;s real numbers, and each hall explains how its artifacts are picked.
        </p>
        <dl className="space-y-1">
          {rules.map(([t, d]) => (
            <div key={t}>
              <dt className="inline font-semibold">{t}: </dt>
              <dd className="inline">{d}</dd>
            </div>
          ))}
        </dl>
      </Plain>

      <section aria-label="Floor plan" className="museum-floor mt-8 rounded-lg border border-chalk/10 p-4 sm:p-6">
        <p className="mb-4 text-sm text-fog">Floor plan: halls in order, oldest first.</p>
        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {doors.map((d, i) => (
            <li key={d.year}>
              <MuseumDoor door={d} i={i} />
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
