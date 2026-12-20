// One shared 60-second poll of Sleeper's live scores for the browser. Everything that shows live points (the home scoreboard, the tab title)
// reads from here, so a page with several of them still makes one request a minute. It checks the schedule too: on game days it asks every
// 60 seconds, the rest of the week every 5 minutes, and it stops while the tab is hidden. After a failed try it retries sooner, then backs off.
import { useSyncExternalStore } from "react";
import { isGameWindow } from "./game-window";

const API = "https://api.sleeper.app/v1";

export type LiveSnap = { leagueId: string | null; week: number | null; points: Record<number, number>; at: number | null; failed: boolean };
const EMPTY: LiveSnap = { leagueId: null, week: null, points: {}, at: null, failed: false };

let snap: LiveSnap = EMPTY;
const subs = new Set<() => void>();
let timer: ReturnType<typeof setTimeout> | undefined;
let misses = 0;
let leagueId: string | null = null;

export { isGameWindow };

const emit = () => subs.forEach((f) => f());

async function load() {
  if (!leagueId) return;
  const id = leagueId;
  try {
    const state = await (await fetch(`${API}/state/nfl`)).json();
    const week: number = state.week;
    const rows: { roster_id: number; points: number }[] = await (await fetch(`${API}/league/${id}/matchups/${week}`)).json();
    if (!Array.isArray(rows)) throw new Error("bad response");
    snap = { leagueId: id, week, points: Object.fromEntries(rows.map((r) => [r.roster_id, r.points ?? 0])), at: Date.now(), failed: false };
    misses = 0;
  } catch {
    misses++;
    snap = { ...snap, failed: true };
  }
  emit();
  schedule();
}

function schedule() {
  clearTimeout(timer);
  if (!subs.size) return;
  const normal = isGameWindow() ? 60_000 : 300_000;
  const wait = misses ? Math.min(normal, 10_000 * 2 ** (misses - 1)) : normal; // 10s, 20s, 40s, then the usual pace
  timer = setTimeout(() => {
    if (document.visibilityState === "visible") void load();
    else schedule();
  }, wait);
}

function onVisible() {
  if (document.visibilityState === "visible" && subs.size && (!snap.at || Date.now() - snap.at > 45_000)) void load();
}

function subscribe(cb: () => void) {
  subs.add(cb);
  if (subs.size === 1) {
    document.addEventListener("visibilitychange", onVisible);
    void load();
  }
  return () => {
    subs.delete(cb);
    if (!subs.size) {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    }
  };
}

/** Live points by roster id for this league. Before the first answer (and on the server) it is empty, so pages show their saved numbers. */
export function useLive(league: string): LiveSnap {
  leagueId = league;
  return useSyncExternalStore(subscribe, () => snap, () => EMPTY);
}
