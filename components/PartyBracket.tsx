"use client";

import { useMemo, useState } from "react";
import { ROUND_NAMES, simulate, type Entrant, type SimGame } from "@/lib/party-sim";

const ROUNDS = ROUND_NAMES.length;

function Side({ e, score, week, won }: { e: Entrant; score?: number; week?: number; won: boolean }) {
  return (
    <div className={`flex items-center justify-between gap-3 ${won ? "" : "opacity-60"}`}>
      <span className="min-w-0">
        <span className="num mr-2 text-xs text-fog">{e.seed}</span>
        <span className="font-semibold" style={{ color: e.color }}>
          {e.name}
        </span>{" "}
        <span className="num text-sm text-fog">{e.year}</span>
        {e.champ && (
          <span className="ml-1 text-xs text-bulb" data-tip="Won the real title that season" data-tap>
            champ
          </span>
        )}
        <span className="block truncate text-xs text-fog">{e.team}</span>
      </span>
      {score != null && (
        <span className="text-right">
          <span className={`num block ${won ? "font-bold text-chalk" : "text-fog"}`}>{score.toFixed(1)}</span>
          <span className="num block text-[0.7rem] text-fog">
            {e.year} wk {week}
          </span>
        </span>
      )}
    </div>
  );
}

function GameCard({ g, seeds }: { g: SimGame; seeds: Record<number, Entrant> }) {
  if (g.bye) {
    const e = seeds[g.winner];
    return (
      <li className="rounded-md border border-chalk/10 bg-pitch/60 px-3 py-2 text-sm">
        <Side e={e} won />
        <p className="mt-1 text-xs text-fog">First-round bye</p>
      </li>
    );
  }
  const A = seeds[g.a!];
  const B = seeds[g.b!];
  const series = g.legs.length > 1;
  const last = g.legs[g.legs.length - 1];
  return (
    <li className="space-y-1.5 rounded-md border border-chalk/10 bg-pitch/60 px-3 py-2">
      {series ? (
        <>
          <Side e={A} won={g.winner === A.seed} />
          <Side e={B} won={g.winner === B.seed} />
          <ol className="mt-2 space-y-1 border-t border-chalk/10 pt-2 text-sm">
            {g.legs.map((l, i) => (
              <li key={i} className="num flex justify-between text-fog">
                <span>Game {i + 1}</span>
                <span>
                  <span className={l.aScore > l.bScore ? "font-bold text-chalk" : ""}>{l.aScore.toFixed(1)}</span>
                  <span className="text-[0.7rem]"> ({A.year} wk {l.aWeek})</span> to{" "}
                  <span className={l.bScore > l.aScore ? "font-bold text-chalk" : ""}>{l.bScore.toFixed(1)}</span>
                  <span className="text-[0.7rem]"> ({B.year} wk {l.bWeek})</span>
                </span>
              </li>
            ))}
          </ol>
        </>
      ) : (
        <>
          <Side e={A} score={last.aScore} week={last.aWeek} won={g.winner === A.seed} />
          <Side e={B} score={last.bScore} week={last.bWeek} won={g.winner === B.seed} />
        </>
      )}
    </li>
  );
}

export function PartyBracket({ entrants, official, officialSeed }: { entrants: Entrant[]; official: SimGame[]; officialSeed: number }) {
  const seeds = useMemo(() => Object.fromEntries(entrants.map((e) => [e.seed, e])) as Record<number, Entrant>, [entrants]);
  const [runSeed, setRunSeed] = useState(officialSeed);
  const [shown, setShown] = useState(0);
  const games = useMemo(() => (runSeed === officialSeed ? official : simulate(seeds, runSeed)), [runSeed, officialSeed, official, seeds]);
  const final = games.find((g) => g.round === ROUNDS - 1);
  const champ = final && shown >= ROUNDS ? seeds[final.winner] : null;
  const runNo = runSeed - officialSeed + 1;

  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => setShown((s) => Math.min(ROUNDS, s + 1))}
          disabled={shown >= ROUNDS}
          className="rounded-full bg-bulb px-5 py-2 font-bold text-turf disabled:opacity-40"
        >
          {shown === 0 ? "Reveal the first round" : "Reveal next round"}
        </button>
        <button type="button" onClick={() => setShown(ROUNDS)} disabled={shown >= ROUNDS} className="rounded-full border border-chalk/30 px-4 py-2 text-sm font-semibold disabled:opacity-40">
          Reveal all
        </button>
        <button type="button" onClick={() => setShown(0)} disabled={shown === 0} className="rounded-full border border-chalk/30 px-4 py-2 text-sm font-semibold disabled:opacity-40">
          Start over
        </button>
        <button
          type="button"
          onClick={() => {
            setRunSeed((s) => s + 1);
            setShown(0);
          }}
          className="rounded-full border border-bulb/60 px-4 py-2 text-sm font-semibold text-bulb"
        >
          Run a new tournament
        </button>
        <p aria-live="polite" className="text-sm text-fog">
          {runNo === 1 ? "Official run." : `Run ${runNo}.`} {shown === 0 ? "Nothing revealed yet." : shown >= ROUNDS ? "Every round revealed." : `${ROUND_NAMES[shown - 1]} revealed.`}
        </p>
      </div>

      {champ && (
        <div className="mt-6 rounded-md border-2 border-bulb bg-sideline px-5 py-4">
          <p className="display text-sm tracking-widest text-bulb">All-time champion</p>
          <p className="display mt-1 text-4xl" style={{ color: champ.color }}>
            {champ.name}, {champ.year}
          </p>
          <p className="mt-1 text-fog">
            {champ.team}. Seed {champ.seed}, {champ.avg.toFixed(1)} adjusted points a week.
          </p>
        </div>
      )}

      {Array.from({ length: shown }, (_, i) => shown - 1 - i).map((round) => (
        <section key={`${runSeed}-${round}`} className="mt-8">
          <h3 className="display text-2xl">{ROUND_NAMES[round]}</h3>
          <ul className={`mt-3 grid gap-3 ${round >= 4 ? "md:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-4"}`}>
            {games
              .filter((g) => g.round === round)
              .map((g, i) => (
                <GameCard key={i} g={g} seeds={seeds} />
              ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
