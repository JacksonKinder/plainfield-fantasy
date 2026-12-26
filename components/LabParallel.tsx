"use client";

import { useMemo, useState } from "react";
import { DEFAULTS, simulate, type Settings, type SeasonSim } from "./LabCore";

const f1 = (n: number) => n.toFixed(1);

function Seg<T extends string | number>({ label, value, opts, onChange }: { label: string; value: T; opts: [T, string][]; onChange: (v: T) => void }) {
  return (
    <fieldset>
      <legend className="mb-1 text-sm text-fog">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {opts.map(([v, text]) => (
          <button
            key={String(v)}
            type="button"
            aria-pressed={v === value}
            onClick={() => onChange(v)}
            className={`min-h-11 rounded-full border px-4 text-sm font-semibold ${v === value ? "border-chalk bg-chalk text-turf" : "border-chalk/30 text-fog hover:text-chalk"}`}
          >
            {text}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function LabParallel({ seasons, names }: { seasons: SeasonSim[]; names: Record<string, string> }) {
  const [st, setSt] = useState<Settings>(DEFAULTS);
  const runs = useMemo(() => seasons.map((s) => ({ s, r: simulate(s, st) })), [seasons, st]);
  const nm = (s: SeasonSim, i: number) => names[s.teams[i]];
  const swing = new Map<string, { real: number; alt: number }>();
  for (const { s, r } of runs) {
    const a = swing.get(s.teams[s.realChamp]) ?? { real: 0, alt: 0 };
    a.real++;
    swing.set(s.teams[s.realChamp], a);
    const b = swing.get(s.teams[r.champion]) ?? { real: 0, alt: 0 };
    b.alt++;
    swing.set(s.teams[r.champion], b);
  }
  const robbed = [...swing.entries()].filter(([, v]) => v.alt > v.real).sort((a, b) => b[1].alt - b[1].real - (a[1].alt - a[1].real));
  return (
    <div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Seg label="Weekly median game" value={st.median} opts={[["real", "As it was"], ["on", "On every year"], ["off", "Off every year"]]} onChange={(median) => setSt({ ...st, median })} />
        <Seg label="Playoff teams" value={st.size} opts={[[4, "4"], [6, "6"], [8, "8"]]} onChange={(size) => setSt({ ...st, size })} />
        <Seg label="Seeding" value={st.seed} opts={[["record", "By record"], ["points", "By points scored"]]} onChange={(seed) => setSt({ ...st, seed })} />
        <p className="text-sm text-fog">
          Scoring format cannot be changed here: player stat data only exists for 2026, so older seasons cannot be re-scored. See the 2026 table below.
        </p>
        <button type="button" className="min-h-11 w-fit rounded-full border border-chalk/30 px-4 text-sm font-semibold" onClick={() => setSt(DEFAULTS)}>
          Back to real settings
        </button>
      </div>
      <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
        {runs.map(({ s, r }) => {
          const same = r.champion === s.realChamp;
          const inAlt = new Set(r.field);
          const gained = r.field.filter((i) => !s.realField.includes(i));
          const lost = s.realField.filter((i) => !inAlt.has(i));
          return (
            <article key={s.year} className="min-w-0 rounded-md border border-chalk/10 bg-pitch/60 p-4">
              <h3 className="display text-2xl">{s.year}</h3>
              <p className="mt-1">
                Alternate champion: <span className="font-bold text-bulb">{nm(s, r.champion)}</span>
              </p>
              <p className={same ? "text-win" : "text-loss"}>
                {same ? "Same as the real champion." : `Real champion: ${nm(s, s.realChamp)}`}
              </p>
              <p className="mt-2 text-sm text-fog">Runner-up: {nm(s, r.runnerUp)}</p>
              <p className="mt-2 text-sm">
                <span className="text-fog">Field:</span> {r.field.map((i, k) => `${k + 1}. ${nm(s, i)}`).join(", ")}
              </p>
              {(gained.length > 0 || lost.length > 0) && (
                <p className="mt-2 text-sm text-fog">
                  {gained.length > 0 && <>Now in: <span className="text-win">{gained.map((i) => nm(s, i)).join(", ")}</span>. </>}
                  {lost.length > 0 && <>Now out: <span className="text-loss">{lost.map((i) => nm(s, i)).join(", ")}</span>.</>}
                </p>
              )}
              <ul className="mt-3 space-y-1 text-sm">
                {r.games.map((g, k) => (
                  <li key={k} className="num">
                    <span className="text-fog">Wk {g.week} {g.label}:</span>{" "}
                    <span className={g.winner === g.a ? "font-bold" : ""}>{nm(s, g.a)} {f1(g.pa)}</span>
                    {" vs "}
                    <span className={g.winner === g.b ? "font-bold" : ""}>{nm(s, g.b)} {f1(g.pb)}</span>
                  </li>
                ))}
              </ul>
            </article>
          );
        })}
      </div>
      <h3 className="display mt-8 text-2xl">Who got robbed</h3>
      {robbed.length === 0 ? (
        <p className="mt-2 text-fog">With these settings nobody gains a title over what really happened.</p>
      ) : (
        <ul className="mt-2 space-y-1">
          {robbed.map(([id, v]) => (
            <li key={id}>
              <span className="font-semibold">{names[id]}</span>: {v.alt} alternate {v.alt === 1 ? "title" : "titles"} against {v.real} real{" "}
              {v.real === 1 ? "title" : "titles"}.
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
