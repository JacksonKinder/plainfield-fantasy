"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { buildReplay, FIELD_X, FIELD_Y, type Frame } from "@/lib/replay";
import { clipSearchUrl } from "@/lib/clips";
import { matchupStory, type PointLine } from "@/lib/consequence";
import type { BigPlay, Stake } from "@/lib/bigplays";

export const ord = (n: number) => `${n}${["th", "st", "nd", "rd"][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10 < 4 ? n % 10 : 0]}`;
const cleanDesc = (d: string | null) => (d ?? "").replace(/^\([^)]*\)\s*/, "").replace(/^\(Shotgun\)\s*/, "");
const spot = (p: BigPlay) => (p.yl > 50 ? `own ${100 - p.yl}` : p.yl === 50 ? "midfield" : `${p.def} ${p.yl}`);
export const headline = (p: BigPlay) => `${p.yards}-yard ${p.td ? "touchdown " : ""}${p.type === "pass" ? "pass" : "run"}`;
export const lastName = (n: string | null) => (n ? n.slice(n.lastIndexOf(".") + 1) : "");

/** The field, the line of scrimmage, the first down marker and the dots for one frame of one play. */
function Field({ frame, los, togo, goal, label }: { frame: Frame; los: number; togo: number | null; goal: boolean; label: string }) {
  const yardLines = [];
  for (let x = 10; x <= 110; x += 5) yardLines.push(x);
  const numbers = [20, 30, 40, 50, 60, 70, 80, 90, 100];
  const hash = [];
  for (let x = 11; x < 110; x++) hash.push(`M${x} 22.6v1.1M${x} 29.6v1.1`);
  const carrier = frame.dots.find((d) => d.carrier);
  return (
    <svg viewBox={`-1 -1 ${FIELD_X + 2} ${FIELD_Y + 2}`} role="img" aria-label={label} className="block h-auto w-full rounded-lg">
      <defs>
        <linearGradient id="turf" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#123a8c" />
          <stop offset="1" stopColor="#0b2766" />
        </linearGradient>
        <filter id="soft" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="0.55" />
        </filter>
      </defs>
      <rect x="0" y="0" width={FIELD_X} height={FIELD_Y} rx="1.6" fill="url(#turf)" />
      {[...Array(10)].map((_, i) => (i % 2 ? <rect key={i} x={10 + i * 10} y="0" width="10" height={FIELD_Y} fill="#fff" opacity="0.035" /> : null))}
      <rect x="0" y="0" width="10" height={FIELD_Y} fill="#ff8433" opacity="0.32" />
      <rect x="110" y="0" width="10" height={FIELD_Y} fill="#38c8ff" opacity="0.3" />
      {yardLines.map((x) => (
        <line key={x} x1={x} y1="0" x2={x} y2={FIELD_Y} stroke="#fff" strokeOpacity={x % 10 === 0 ? 0.5 : 0.22} strokeWidth={x === 10 || x === 110 ? 0.5 : 0.22} />
      ))}
      <path d={hash.join("")} stroke="#fff" strokeOpacity="0.28" strokeWidth="0.15" fill="none" />
      {numbers.map((x) => (
        <g key={x} fill="#fff" opacity="0.4" fontSize="3.4" fontWeight="700" textAnchor="middle" style={{ fontFamily: "var(--font-display)" }}>
          <text x={x} y="10.2">{Math.min(x - 10, 110 - x)}</text>
          <text x={x} y="46.4">{Math.min(x - 10, 110 - x)}</text>
        </g>
      ))}
      <line x1={los} y1="0" x2={los} y2={FIELD_Y} stroke="#7fdcff" strokeWidth="0.35" strokeDasharray="1.1 0.8" />
      {togo !== null && !goal && los + togo < 110 && <line x1={los + togo} y1="0" x2={los + togo} y2={FIELD_Y} stroke="#ffd23a" strokeWidth="0.45" />}

      {frame.trail.length > 1 && (
        <>
          <polyline points={frame.trail.map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(" ")} fill="none" stroke="#ff8433" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" opacity="0.4" filter="url(#soft)" />
          <polyline points={frame.trail.map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(" ")} fill="none" stroke="#ffd2ac" strokeWidth="0.45" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}

      {frame.dots.map((d, i) => (
        <g key={i}>
          {d.carrier && <circle cx={d.x} cy={d.y} r="2.3" fill="none" stroke="#ffd2ac" strokeWidth="0.3" className="ring" />}
          <circle cx={d.x} cy={d.y} r={d.carrier ? 1.45 : 1.1} fill={d.side === "off" ? "#ff8433" : "#7fdcff"} stroke={d.carrier ? "#fff" : "#06163a"} strokeWidth={d.carrier ? 0.35 : 0.25} />
        </g>
      ))}
      {frame.dots.filter((d) => d.label).map((d, i) => (
        <text key={i} x={d.x} y={d.y - 2.5} textAnchor="middle" fontSize="2.3" fontWeight="700" fill="#fff" stroke="#06163a" strokeWidth="0.55" paintOrder="stroke" style={{ fontFamily: "var(--font-body)" }}>
          {d.label}
        </text>
      ))}

      <ellipse cx={frame.ball.x} cy={frame.ball.y + 0.4} rx={0.8} ry={0.4} fill="#000" opacity={0.35} />
      <ellipse cx={frame.ball.x} cy={frame.ball.y - frame.ball.lift * 0.55} rx="0.95" ry="0.6" fill="#b85a1c" stroke="#fff" strokeWidth="0.15" transform={`rotate(-20 ${frame.ball.x} ${frame.ball.y - frame.ball.lift * 0.55})`} />

      {frame.scored && carrier && (
        <g>
          <circle cx={carrier.x} cy={carrier.y} r="2" fill="none" stroke="#ff8433" strokeWidth="0.6" className="burst" />
          <circle cx={carrier.x} cy={carrier.y} r="2" fill="none" stroke="#7fdcff" strokeWidth="0.4" className="burst burst2" />
          <text x="115" y={FIELD_Y / 2} textAnchor="middle" fontSize="4.2" fontWeight="800" fill="#fff" opacity="0.9" transform={`rotate(90 115 ${FIELD_Y / 2})`} className="td-text" style={{ fontFamily: "var(--font-display)", letterSpacing: "0.4px" }}>
            TOUCHDOWN
          </text>
        </g>
      )}
    </svg>
  );
}

/** One play: the field with controls, the play facts, who it mattered to in the league, and a link to the real clip. `extra` goes under the league lines. */
export function ReplayPlayer({ play, extra }: { play: BigPlay; extra?: ReactNode }) {
  const replay = useMemo(() => buildReplay(play), [play]);
  const [reduced, setReduced] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [t, setT] = useState(0);
  const [showClip, setShowClip] = useState(false);
  const tRef = useRef(0);

  useEffect(() => {
    setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  // A new play starts from the snap. With reduced motion it opens on the finished picture and waits for the Play button.
  useEffect(() => {
    const start = reduced ? replay.duration : 0;
    tRef.current = start;
    setT(start);
    setPlaying(!reduced);
    setShowClip(false);
  }, [replay, reduced]);

  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    let id = 0;
    const tick = (now: number) => {
      tRef.current = Math.min(replay.duration, tRef.current + ((now - last) / 1000) * speed);
      last = now;
      setT(tRef.current);
      if (tRef.current >= replay.duration) return setPlaying(false);
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [playing, speed, replay]);

  const frame = replay.frame(t);
  const done = t >= replay.duration - 0.001;
  const scrub = (v: number) => {
    tRef.current = v;
    setT(v);
    setPlaying(false);
  };
  const restart = () => {
    tRef.current = 0;
    setT(0);
    setPlaying(true);
  };
  const toggle = () => (done ? restart() : setPlaying((p) => !p));
  const label = `${headline(play)}: ${lastName(play.target.name)}${play.qb?.name ? ` from ${lastName(play.qb.name)}` : ""}, ${play.off} against ${play.def}`;
  const ts = play.targetStake;
  const qs = play.qbStake;
  const chip = (on: boolean) => `rounded-full border px-4 py-1.5 text-sm font-semibold ${on ? "border-chalk bg-chalk text-turf" : "border-chalk/20 text-fog hover:text-chalk"}`;

  return (
    <section aria-label="Replay">
      <div className="rounded-xl border border-chalk/10 bg-pitch p-3 sm:p-4">
        <Field frame={frame} los={replay.los} togo={play.togo} goal={play.yl <= (play.togo ?? 99)} label={label} />

        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button type="button" onClick={toggle} className="min-w-24 rounded-full bg-bulb px-5 py-2 font-bold text-turf">
            {done ? "Replay" : playing ? "Pause" : "Play"}
          </button>
          <label className="flex min-w-40 flex-1 items-center gap-2 text-sm text-fog">
            <span className="sr-only">Scrub through the play</span>
            <input type="range" min={0} max={replay.duration} step="any" value={t} onChange={(e) => scrub(Number(e.target.value))} className="w-full accent-[#ff8433]" />
          </label>
          <div className="flex gap-1" role="group" aria-label="Speed">
            {[0.5, 1, 2].map((s) => (
              <button key={s} type="button" aria-pressed={speed === s} onClick={() => setSpeed(s)} className={chip(speed === s)}>
                {s}x
              </button>
            ))}
          </div>
        </div>
        <p className="mt-2 text-xs text-fog">
          Offense is orange and moves to the right, defense is blue. A drawing built from the play-by-play, not real tracking: where each dot is mid-play is a guess, but the
          spot, the gain and the side of the field are real.
        </p>
      </div>

      <div className="mt-4 rounded-xl border border-chalk/10 bg-pitch p-5">
        <p className="text-sm text-fog">
          {play.season} {play.post ? "playoffs" : `week ${play.week}`} · {play.off} vs {play.def} · {play.qtr ? `Q${play.qtr} ${play.time ?? ""}` : ""}
          {play.down ? ` · ${ord(play.down)} & ${play.togo}` : ""} · ball on {spot(play)}
        </p>
        <h2 className="display mt-1 text-4xl text-bulb">{headline(play)}</h2>
        <p className="mt-1 text-lg">
          {play.target.name} {play.qb?.name ? <span className="text-fog">from {play.qb.name}</span> : null}
        </p>
        <p className="mt-2 text-sm text-fog">{cleanDesc(play.desc)}</p>

        <div className="mt-4 border-t border-chalk/10 pt-4">
          <p className="font-semibold">Why it mattered in fantasy</p>
          <Worth title={`${lastName(play.target.name)}${play.type === "pass" ? " (catch)" : " (run)"}`} lines={play.breakdown.target} total={play.pts.target} />
          {play.breakdown.qb ? <Worth title={`${lastName(play.qb?.name ?? null)} (throw)`} lines={play.breakdown.qb} total={play.pts.qb ?? 0} /> : null}
          <p className="mt-1 text-xs text-fog">Points use our league&apos;s own scoring for {play.season}. A close estimate: it does not model every setting.</p>

          <Story who={lastName(play.target.name)} stake={ts} pts={play.pts.target} nobody={play.post ? "Playoff weeks are not matched to league rosters." : `${lastName(play.target.name)} was not on a league roster that week, so no team felt this one.`} />
          {qs && play.pts.qb !== null ? <Story who={lastName(play.qb?.name ?? null)} stake={qs} pts={play.pts.qb} nobody="" quarterback /> : null}
          {extra}
        </div>

        <div className="mt-4 border-t border-chalk/10 pt-4">
          <p className="font-semibold">The real play</p>
          {play.clip && showClip ? (
            <div className="mt-2 aspect-video w-full overflow-hidden rounded-lg border border-chalk/10">
              <iframe
                className="h-full w-full"
                src={`https://www.youtube-nocookie.com/embed/${play.clip}`}
                title={`NFL video of ${headline(play)}`}
                allow="encrypted-media; picture-in-picture"
                allowFullScreen
                loading="lazy"
                referrerPolicy="strict-origin-when-cross-origin"
              />
            </div>
          ) : null}
          <div className="mt-2 flex flex-wrap items-center gap-3">
            {play.clip && !showClip ? (
              <button type="button" onClick={() => setShowClip(true)} className="rounded-full bg-bulb px-5 py-2 font-semibold text-turf">
                Load the NFL clip
              </button>
            ) : null}
            {!play.clip && play.clipUrl ? (
              <a href={play.clipUrl} target="_blank" rel="noreferrer noopener" className="rounded-full bg-bulb px-5 py-2 font-semibold text-turf">
                Watch the NFL video
              </a>
            ) : null}
            <a href={clipSearchUrl(play)} target="_blank" rel="noreferrer noopener" className={play.clipUrl || play.clip ? "text-sm text-fog underline" : "rounded-full border border-bulb px-5 py-2 font-semibold text-bulb"}>
              {play.clipUrl || play.clip ? "Search for other angles" : "Find the official highlight"}
            </a>
          </div>
          <p className="mt-2 text-xs text-fog">
            {play.clip
              ? "The clip loads from YouTube only when you press the button. It is the NFL's own upload."
              : play.clipUrl
                ? "Opens the NFL's own video of this play on nfl.com in a new tab. We do not copy or host NFL video."
                : "We do not copy NFL video. This opens a search for the league's official highlight on YouTube."}
          </p>
        </div>
      </div>
    </section>
  );
}

/** The points a play was worth, line by line, adding up to a total. */
function Worth({ title, lines, total }: { title: string; lines: PointLine[]; total: number }) {
  if (!lines.length) return null;
  return (
    <div className="mt-2 rounded-lg border border-chalk/10 bg-pitch/60 px-3 py-2">
      <p className="flex items-baseline justify-between text-sm font-semibold">
        <span>{title}</span>
        <span className="num text-bulb">about {total} points</span>
      </p>
      <ul className="mt-1 space-y-0.5 text-sm text-fog">
        {lines.map((l) => (
          <li key={l.label} className="flex justify-between gap-3">
            <span>{l.label}</span>
            <span className="num">{l.pts > 0 ? "+" : ""}{l.pts}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Which league team had the player, what the final score was, and whether the play changed the result. */
function Story({ who, stake, pts, nobody, quarterback }: { who: string; stake: Stake | null; pts: number; nobody: string; quarterback?: boolean }) {
  if (!stake) return nobody ? <p className="mt-3 text-fog">{nobody}</p> : null;
  const full = stake.myScore !== null && stake.oppScore !== null;
  const lines = full ? matchupStory({ player: who, team: stake.teamName, opp: stake.oppTeamName, started: stake.started, pts, myScore: stake.myScore as number, oppScore: stake.oppScore as number }) : [];
  return (
    <div className="mt-3">
      <p>
        <strong className="text-bulb">{stake.teamName}</strong> ({stake.ownerName}) {stake.started ? "started" : "had on the bench"} {who}
        {quarterback ? " at quarterback" : ""} that week{stake.oppTeamName ? <>, against {stake.oppTeamName}</> : null}.
      </p>
      {lines.map((l, i) => (
        <p key={i} className="mt-1 text-sm text-fog">
          {l}
        </p>
      ))}
    </div>
  );
}
