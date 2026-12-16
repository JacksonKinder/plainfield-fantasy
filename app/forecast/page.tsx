import { forecast } from "@/lib/narrative";
import { f1 } from "@/lib/format";
import { Chip, NameLink, Plain, PageTitle, Section } from "@/components/ui";

export const metadata = { title: "Fantasy forecast" };

const pctx = (p: number) => `${Math.round(p * 100)}%`;
const SKY_ICON: Record<string, string> = { "Clear skies": "☀", "Partly sunny": "⛅", "Thick fog": "🌫" };

export default function Forecast() {
  const f = forecast();
  return (
    <>
      <PageTitle
        title="Fantasy forecast"
        sub={f.mode === "upcoming" ? `The outlook for week ${f.week} of ${f.year}.` : `No games left to forecast, so here is how the week ${f.week} forecast held up.`}
      />
      <Plain>
        <p>
          A weather report for fantasy football, built from each team&apos;s scoring this season. Clear skies means the favorite wins at least 70%
          of the time in our model, partly sunny at least 58%, and thick fog means a near coin flip. A trap game is a favorite of at least 55% whose
          last three scores average at least 5 points below its season average. An upset alert is an underdog in better recent form than a
          favorite under 65%.
        </p>
        <p>These are model estimates, not facts. Real games do not care about our model.</p>
      </Plain>

      <Section title="Matchups">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {f.casts.map((c) => {
            const won = c.result ? (c.result.aPts > c.result.bPts ? c.a : c.result.bPts > c.result.aPts ? c.b : null) : null;
            return (
              <article key={c.a + c.b} className="rounded-lg border border-chalk/10 bg-pitch p-5">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm text-fog">{c.label}</p>
                  <p className="text-sm font-semibold text-bulb">
                    <span aria-hidden>{SKY_ICON[c.sky]} </span>
                    {c.sky}
                  </p>
                </div>
                <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1">
                  <Chip id={c.fav} />
                  <span className="num font-semibold">{pctx(c.favProb)}</span>
                  <Chip id={c.dog} />
                  <span className="num text-fog">{pctx(1 - c.favProb)}</span>
                </div>
                <p className="num mt-3 text-sm text-fog">
                  Typical scores: <NameLink id={c.a} /> {f1(c.aMean)}, <NameLink id={c.b} /> {f1(c.bMean)}
                </p>
                <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold">
                  {c.trap && <span className="rounded-full border border-loss/60 px-3 py-1 text-loss">Trap game</span>}
                  {c.upset && <span className="rounded-full border border-bulb/60 px-3 py-1 text-bulb">Upset alert</span>}
                </div>
                {c.result && (
                  <p className="mt-3 border-t border-chalk/10 pt-3 text-sm">
                    Final: <span className="num">{c.result.aPts.toFixed(2)} to {c.result.bPts.toFixed(2)}</span>.{" "}
                    {won === null ? "A tie." : won === c.fav ? "The favorite held on." : "Upset. The forecast missed this one."}
                  </p>
                )}
              </article>
            );
          })}
        </div>
      </Section>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        <Section title="Heat waves">
          {f.hot.length ? (
            <ul className="space-y-2">
              {f.hot.map((h) => (
                <li key={h.ownerId} className="rounded-md border border-win/30 bg-pitch/60 px-4 py-3 text-sm">
                  <Chip id={h.ownerId} />
                  <p className="num mt-1 text-fog">
                    Last 3: {f1(h.last3)} a week, {h.diff >= 0 ? "+" : ""}
                    {f1(h.diff)} vs season average{h.streak >= 3 ? `, ${h.streak} straight wins` : ""}.
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-fog">Nobody is running hot right now.</p>
          )}
        </Section>
        <Section title="Cold fronts">
          {f.cold.length ? (
            <ul className="space-y-2">
              {f.cold.map((h) => (
                <li key={h.ownerId} className="rounded-md border border-loss/30 bg-pitch/60 px-4 py-3 text-sm">
                  <Chip id={h.ownerId} />
                  <p className="num mt-1 text-fog">
                    Last 3: {f1(h.last3)} a week, {f1(h.diff)} vs season average{h.streak <= -3 ? `, ${-h.streak} straight losses` : ""}.
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-fog">Nobody is in a deep freeze right now.</p>
          )}
        </Section>
      </div>
    </>
  );
}
