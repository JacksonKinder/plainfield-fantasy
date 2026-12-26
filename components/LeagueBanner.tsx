import { getModel } from "@/lib/league";

/** The league banner at the top of the trophy room, built from the data so it is never out of date (it replaces the old Canva picture). */
export function LeagueBanner() {
  const m = getModel();
  const teams = Object.values(m.managers).filter((x) => x.active).length;
  const est = Math.min(...m.seasons.map((s) => s.year));
  const underway = m.seasons.some((s) => !s.champion);
  return (
    <section className="mt-6 overflow-hidden rounded-xl border border-chalk/10 bg-pitch" aria-label="League banner">
      <div className="px-6 pb-6 pt-8 sm:px-10">
        <h2 className="display wordmark text-5xl sm:text-7xl">PLAINFIELD FANTASY</h2>
        <p className="mt-2 text-lg text-fog">
          {teams} teams. Est. {est}.{underway ? ` ${m.current.year} playoffs underway.` : ""}
        </p>
      </div>
    </section>
  );
}
