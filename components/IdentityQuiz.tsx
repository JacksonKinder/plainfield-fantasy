"use client";
import { useState } from "react";
import Link from "next/link";

type Vec = { id: string; name: string; color: string; v: number[] };
type Q = { q: string; trait: number; opts: { text: string; val: number }[] };

// trait indexes follow TRAITS in lib/identity.ts: 0 waivers, 1 trades, 2 lineup, 3 reach, 4 boom or bust, 5 draft hits
const QUESTIONS: Q[] = [
  { q: "A hot free agent shows up on Tuesday. What do you do?", trait: 0, opts: [{ text: "Claim him before breakfast", val: 0.95 }, { text: "Look, then maybe", val: 0.5 }, { text: "I like my team as it is", val: 0.05 }] },
  { q: "Your phone buzzes with a trade offer.", trait: 1, opts: [{ text: "Love it, I send three of my own", val: 0.95 }, { text: "I will hear them out", val: 0.5 }, { text: "Decline and keep the roster", val: 0.05 }] },
  { q: "It is Sunday morning. How do you set your lineup?", trait: 2, opts: [{ text: "Checked all week, nothing slips", val: 0.95 }, { text: "A quick look", val: 0.5 }, { text: "Trust my gut and go", val: 0.05 }] },
  { q: "Your favorite player is ranked 40 picks later than where you want him.", trait: 3, opts: [{ text: "Take him now", val: 0.95 }, { text: "Wait one round", val: 0.5 }, { text: "Follow the board", val: 0.05 }] },
  { q: "Pick a roster style.", trait: 4, opts: [{ text: "Swing for 200 point weeks", val: 0.95 }, { text: "A bit of both", val: 0.5 }, { text: "Steady 120 every week", val: 0.05 }] },
  { q: "Late in the draft, how do you pick?", trait: 5, opts: [{ text: "Scouting notes and a plan", val: 0.95 }, { text: "Best name left", val: 0.5 }, { text: "Whoever the auto picker likes", val: 0.05 }] },
];

export function IdentityQuiz({ managers }: { managers: Vec[] }) {
  const [answers, setAnswers] = useState<(number | null)[]>(QUESTIONS.map(() => null));
  const done = answers.every((a) => a != null);
  const dist = (v: number[]) => Math.sqrt(QUESTIONS.reduce((s, q, i) => s + (v[q.trait] - (answers[i] as number)) ** 2, 0));
  const ranked = done ? [...managers].sort((a, b) => dist(a.v) - dist(b.v)) : [];
  const top = ranked[0];
  return (
    <div className="mt-6 space-y-5">
      {QUESTIONS.map((q, i) => (
        <fieldset key={q.q} className="rounded-md border border-chalk/10 bg-pitch/60 p-4">
          <legend className="px-1 font-semibold">
            <span className="num text-fog">{i + 1}.</span> {q.q}
          </legend>
          <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
            {q.opts.map((o) => (
              <button
                key={o.text}
                type="button"
                aria-pressed={answers[i] === o.val}
                onClick={() => setAnswers((a) => a.map((x, j) => (j === i ? o.val : x)))}
                className={`rounded-md border px-3 py-2 text-left text-sm ${answers[i] === o.val ? "border-bulb bg-bulb/15 text-bulb" : "border-chalk/15 hover:border-bulb/60"}`}
              >
                {o.text}
              </button>
            ))}
          </div>
        </fieldset>
      ))}
      {done && top ? (
        <section className="rounded-lg border border-bulb/50 bg-pitch p-6">
          <p className="text-fog">You play like</p>
          <p className="display break-words text-5xl" style={{ color: top.color }}>
            {top.name}
          </p>
          <p className="mt-2 text-sm text-fog">Next closest: {ranked.slice(1, 3).map((m) => m.name).join(" and ")}.</p>
          <Link href={`/cards/${encodeURIComponent(top.id)}`} className="mt-4 inline-block rounded-md bg-bulb px-4 py-2 font-semibold text-turf">
            See their card
          </Link>
          <button type="button" onClick={() => setAnswers(QUESTIONS.map(() => null))} className="ml-3 text-sm text-fog underline">
            Start over
          </button>
        </section>
      ) : (
        <p className="text-sm text-fog">{answers.filter((a) => a != null).length} of {QUESTIONS.length} answered.</p>
      )}
    </div>
  );
}
