// Big play replays: turns one play-by-play row into a schematic animation (dots on a field).
// NFL player tracking is not public, so nothing here is a real position. It is drawn from what the row does say: the spot of
// the ball, run or pass, the side of the field, the air yards, the yards after the catch and the total gain. Pure functions
// with no React, so the animation is the same on every machine and can be tested.

/** Field units are yards. x runs 0 to 120 along the field (0 is the back of the offense's own end zone, 10 and 110 are the goal lines). y runs 0 to 53.3 across. */
export const FIELD_X = 120;
export const FIELD_Y = 53.3;
const MID = FIELD_Y / 2;

export type ReplayPlay = {
  type: "pass" | "run";
  /** Yards from the offense's spot to the goal line it is attacking (nflverse yardline_100). */
  yl: number;
  yards: number;
  td: boolean;
  air: number | null;
  passLoc: string | null;
  runLoc: string | null;
  runGap: string | null;
  shotgun: boolean;
  qb: { name: string | null } | null;
  target: { name: string | null };
  /** Used only to vary the little details (spacing, lag) so two plays never look identical. */
  id: string;
};

export type Dot = { x: number; y: number; side: "off" | "def"; role: string; label?: string; carrier?: boolean };
export type Frame = {
  dots: Dot[];
  ball: { x: number; y: number; lift: number };
  /** Where the ball carrier has been since the catch or handoff, oldest first. */
  trail: { x: number; y: number }[];
  phase: "set" | "snap" | "air" | "run" | "done";
  /** True from the moment the carrier crosses the goal line on a touchdown. */
  scored: boolean;
  /** 0 to 1 over the whole replay. */
  progress: number;
};
export type Replay = {
  duration: number;
  los: number;
  /** x where the carrier finishes (past the goal line when it is a touchdown). */
  end: number;
  /** x of the catch, or of the handoff for a run. */
  catchX: number;
  frame: (t: number) => Frame;
};

type P = { x: number; y: number };
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
const ease = (u: number) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
const dist = (a: P, b: P) => Math.hypot(a.x - b.x, a.y - b.y);

/** Small stable number from a string, 0 up to 1, so each play gets its own details. */
export function seeded(id: string, salt: number): number {
  let h = 2166136261 ^ salt;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return ((h >>> 0) % 10000) / 10000;
}

/** A point `u` (0 to 1) of the way along a polyline, measured by distance. */
export function along(pts: P[], u: number): P {
  if (pts.length === 1 || u <= 0) return pts[0];
  const lens: number[] = [];
  let total = 0;
  for (let i = 1; i < pts.length; i++) {
    const l = dist(pts[i - 1], pts[i]);
    lens.push(l);
    total += l;
  }
  if (u >= 1 || total === 0) return pts[pts.length - 1];
  let want = u * total;
  for (let i = 0; i < lens.length; i++) {
    if (want <= lens[i]) {
      const k = lens[i] === 0 ? 0 : want / lens[i];
      return { x: lerp(pts[i].x, pts[i + 1].x, k), y: lerp(pts[i].y, pts[i + 1].y, k) };
    }
    want -= lens[i];
  }
  return pts[pts.length - 1];
}

/** Moves from `from` toward `to` by at most `max` yards. */
function step(from: P, to: P, max: number): P {
  const d = dist(from, to);
  if (d <= max || d === 0) return to;
  return { x: from.x + ((to.x - from.x) * max) / d, y: from.y + ((to.y - from.y) * max) / d };
}

/** Left and right as the offense sees it, facing the end zone on the right of the screen: left is the top of the field. */
const side = (loc: string | null) => (loc === "left" ? -1 : loc === "right" ? 1 : 0);

export function surname(name: string | null): string {
  if (!name) return "";
  const i = name.lastIndexOf(".");
  return i >= 0 && i < name.length - 1 ? name.slice(i + 1) : name;
}

// Timing (seconds of replay). Everything after the snap is stretched so even a 90 yard run is watchable and a 40 yard one is not slow.
const SET = 0.9; // players lined up, nothing moving
const SNAP = SET;
const HOLD = 1.3; // after the play ends, the final picture stays up this long

export function buildReplay(play: ReplayPlay): Replay {
  const los = FIELD_X - 10 - play.yl; // x of the line of scrimmage
  const goal = FIELD_X - 10;
  const reach = play.td ? goal + 1.6 : clamp(los + play.yards, los, goal - 0.5);
  const j = (salt: number, amp: number) => (seeded(play.id, salt) - 0.5) * 2 * amp;
  const y0 = MID + j(1, 5); // the ball starts somewhere between the hashes

  // ----- the offense lines up -----
  const ol: P[] = [-4.8, -2.4, 0, 2.4, 4.8].map((d) => ({ x: los - 1, y: y0 + d }));
  const qbSpot: P = { x: los - (play.shotgun ? 5 : 2), y: y0 };
  const rbSpot: P = { x: los - 5, y: y0 + (seeded(play.id, 2) > 0.5 ? 2.6 : -2.6) };
  const teSpot: P = { x: los - 0.6, y: y0 + 7.8 };
  const wr1: P = { x: los - 0.6, y: 4.5 };
  const wr2: P = { x: los - 0.6, y: FIELD_Y - 4.5 };
  const slot: P = { x: los - 1.6, y: y0 - 11 };
  const eligible: { role: string; at: P }[] = [
    { role: "WR", at: wr1 },
    { role: "WR", at: wr2 },
    { role: "WR", at: slot },
    { role: "TE", at: teSpot },
    { role: "RB", at: rbSpot },
  ];

  // ----- who gets the ball, and the path he runs -----
  const loc = side(play.type === "pass" ? play.passLoc : play.runLoc);
  const gapReach = play.runGap === "end" ? 8 : play.runGap === "tackle" ? 5.5 : play.runGap === "guard" ? 2.2 : 3.2;
  const lateral = play.type === "run" ? (loc === 0 ? j(3, 1.5) : loc * gapReach) : loc * 11 + j(4, 3);
  const catchY = clamp(y0 + lateral, 4, FIELD_Y - 4);
  // A pass goes to whoever lines up closest to where it is thrown; a run goes to the back.
  const targetSlot = play.type === "run" ? eligible[4] : [...eligible.slice(0, 4)].sort((a, b) => Math.abs(a.at.y - catchY) - Math.abs(b.at.y - catchY))[0];
  const targetStart = targetSlot.at;

  const airYards = play.type === "pass" ? clamp(play.air ?? Math.max(0, play.yards - 8), -4, 70) : 0;
  const catchX = play.type === "pass" ? clamp(los + airYards, los - 6, goal - 0.5) : los;
  const catchPt: P = { x: catchX, y: play.type === "pass" ? catchY : targetStart.y };

  // After the catch (or through the hole for a run) the carrier drifts toward the nearer sideline and weaves a little.
  const toward = (play.type === "pass" ? catchY : catchY) < MID ? -1 : 1;
  const drift = clamp((reach - catchX) * 0.1, 0, 12) * toward;
  const endY = clamp(catchPt.y + drift + j(5, 1.5), 3, FIELD_Y - 3);
  const runStart: P = play.type === "run" ? { x: los - 1, y: catchY } : catchPt;
  const carry: P[] = [];
  const bends = 3;
  for (let i = 0; i <= bends; i++) {
    const u = i / bends;
    carry.push({ x: lerp(runStart.x, reach, u), y: lerp(runStart.y, endY, u) + (i > 0 && i < bends ? Math.sin(u * 5 + seeded(play.id, 6) * 6) * 1.2 : 0) });
  }
  const carryLen = carry.reduce((s, p, i) => (i ? s + dist(carry[i - 1], p) : 0), 0);

  // ----- the clock of the play -----
  const dropTo: P = { x: qbSpot.x - (play.shotgun ? 1.8 : 5), y: qbSpot.y };
  let tRelease = 0; // when the pass leaves the QB, or when the handoff happens
  let tCatch = 0; // when the carrier has the ball
  let flight = 0;
  if (play.type === "pass") {
    tRelease = SNAP + 1.1;
    flight = clamp(0.45 + dist(dropTo, catchPt) / 30, 0.55, 1.9);
    tCatch = tRelease + flight;
  } else {
    tRelease = SNAP + 0.65;
    tCatch = tRelease + 0.35;
  }
  const carrySpeed = 11; // yards a second, so a long gain takes longer
  const tEnd = tCatch + clamp(carryLen / carrySpeed, 0.5, 8);
  const duration = tEnd + HOLD;
  const scoredAt = play.td ? tCatch + clamp((goal - runStart.x) / carrySpeed, 0.3, 8) : Infinity;

  const carrierAt = (t: number): P => {
    if (t < tCatch) {
      if (play.type === "run") {
        // the back takes the handoff, then bends toward the hole
        const u = ease((t - SNAP) / (tCatch - SNAP));
        return { x: lerp(rbSpot.x, runStart.x, u), y: lerp(rbSpot.y, runStart.y, u) };
      }
      const u = ease((t - SNAP) / (tCatch - SNAP));
      const stem: P = { x: lerp(targetStart.x, catchPt.x, 0.8), y: targetStart.y };
      return along([targetStart, stem, catchPt], u);
    }
    return along(carry, ease((t - tCatch) / (tEnd - tCatch)) * 0.15 + clamp((t - tCatch) / (tEnd - tCatch), 0, 1) * 0.85);
  };
  const carrierTrail = (t: number): P[] => {
    if (t <= tCatch) return [];
    const n = 24;
    const out: P[] = [];
    for (let i = 0; i <= n; i++) out.push(carrierAt(tCatch + ((Math.min(t, tEnd) - tCatch) * i) / n));
    return out;
  };

  // ----- the defense, in a base shell, then chasing the ball -----
  const def: { role: string; at: P; react: number; speed: number }[] = [
    ...[-5.5, -1.8, 1.8, 5.5].map((d, i) => ({ role: "DL", at: { x: los + 1.2, y: y0 + d }, react: 0.05 + i * 0.03, speed: 7.5 })),
    ...[-7, 0, 7].map((d, i) => ({ role: "LB", at: { x: los + 4.5, y: y0 + d }, react: 0.18 + i * 0.04, speed: 8.2 })),
    { role: "CB", at: { x: los + 7, y: 5.5 }, react: 0.22, speed: 9 },
    { role: "CB", at: { x: los + 7, y: FIELD_Y - 5.5 }, react: 0.26, speed: 9 },
    { role: "S", at: { x: los + 14, y: y0 - 9 }, react: 0.3, speed: 9 },
    { role: "S", at: { x: los + 14, y: y0 + 9 }, react: 0.34, speed: 9 },
  ];
  // The corner or safety nearest the target covers him until the catch.
  const cover = def.reduce((best, d, i) => (d.role !== "DL" && d.role !== "LB" && dist(d.at, targetStart) < dist(def[best].at, targetStart) ? i : best), 5);

  const pos = (d: (typeof def)[number], i: number, t: number): P => {
    const live = t - SNAP - d.react;
    if (live <= 0) return d.at;
    // Aim a little behind the carrier so nobody teleports onto him; after the whistle they close in.
    const aim = (): P => {
      if (play.type === "pass" && t < tCatch) {
        if (i === cover) {
          const r = carrierAt(t);
          return { x: r.x + 1.4, y: r.y + (r.y < MID ? -0.8 : 0.8) };
        }
        // everyone else drops into a zone or rushes the passer
        return d.role === "DL" ? { x: dropTo.x - 0.5, y: dropTo.y + (i - 1.5) * 1.5 } : { x: los + 8 + (i % 3) * 2, y: d.at.y };
      }
      const c = carrierAt(t);
      return { x: c.x + 0.7 + (i % 3) * 0.45, y: c.y + ((i % 5) - 2) * 0.55 };
    };
    return step(d.at, aim(), d.speed * live);
  };

  const frame = (tIn: number): Frame => {
    const t = clamp(tIn, 0, duration);
    const moving = t > SNAP;
    const u = (a: number, b: number) => ease((t - a) / (b - a));
    const dots: Dot[] = [];

    // offensive line: pass sets back, run blocks fire out
    const push = play.type === "run" ? 1.8 : -1.2;
    ol.forEach((p, i) => dots.push({ x: p.x + (moving ? push * u(SNAP, SNAP + 0.5) : 0), y: p.y + (moving && play.type === "run" ? loc * 0.9 * u(SNAP, SNAP + 0.6) : 0), side: "off", role: "OL" }));

    // quarterback
    const qbPos: P =
      play.type === "pass"
        ? { x: lerp(qbSpot.x, dropTo.x, u(SNAP, tRelease)), y: qbSpot.y }
        : { x: lerp(qbSpot.x, qbSpot.x - 0.8, u(SNAP, tRelease)), y: qbSpot.y };
    dots.push({ x: qbPos.x, y: qbPos.y, side: "off", role: "QB", label: surname(play.qb?.name ?? null) });

    // receivers and the back
    eligible.forEach((e, i) => {
      const isTarget = e === targetSlot;
      if (isTarget) {
        const c = carrierAt(t);
        dots.push({ x: c.x, y: c.y, side: "off", role: e.role, label: surname(play.target.name), carrier: true });
        return;
      }
      if (e.role === "RB") {
        // on a pass the back stays in to block; he never runs a route here
        dots.push({ x: e.at.x - (moving ? 0.6 * u(SNAP, SNAP + 0.5) : 0), y: e.at.y, side: "off", role: e.role });
        return;
      }
      const depth = 9 + seeded(play.id, 10 + i) * 8;
      dots.push({ x: lerp(e.at.x, e.at.x + depth, u(SNAP, SNAP + 2.2)), y: lerp(e.at.y, e.at.y + (e.at.y < MID ? 3 : -3), u(SNAP, SNAP + 2.2)), side: "off", role: e.role });
    });

    def.forEach((d, i) => {
      const p = pos(d, i, t);
      dots.push({ x: p.x, y: p.y, side: "def", role: d.role });
    });

    // ball
    let ball: Frame["ball"];
    if (t < tRelease) ball = { x: play.type === "pass" ? qbPos.x : lerp(qbSpot.x, rbSpot.x, 0), y: qbPos.y, lift: 0 };
    else if (play.type === "pass" && t < tCatch) {
      const k = (t - tRelease) / flight;
      const from = { x: dropTo.x, y: dropTo.y };
      ball = { x: lerp(from.x, catchPt.x, k), y: lerp(from.y, catchPt.y, k), lift: Math.sin(Math.PI * k) * clamp(dist(from, catchPt) / 4, 2, 11) };
    } else {
      const c = carrierAt(t);
      ball = { x: c.x, y: c.y, lift: 0 };
    }

    const phase: Frame["phase"] = t >= tEnd ? "done" : t >= tCatch ? "run" : t >= tRelease && play.type === "pass" ? "air" : t >= SNAP ? "snap" : "set";
    return { dots, ball, trail: carrierTrail(t), phase, scored: t >= scoredAt, progress: t / duration };
  };

  return { duration, los, end: reach, catchX: play.type === "pass" ? catchX : los, frame };
}
